import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  statements,
  planEnd,
  paise,
  money,
  month,
  span,
  balance,
  sumType,
  dueRules,
  streak,
  stock,
  type Plan,
} from '../src/model.ts'
const base = (): Plan => ({
  id: '1',
  name: 'Tiffin',
  kind: 'Monthly',
  count: 4,
  price: 10001,
  slots: initial().slots,
  policy: 'Refund',
  start: '2024-02-01',
  leave: true,
})
test('Calendar months and inclusive 15-day periods', () => {
  for (const [start, n] of [
    ['2024-02-01', 29],
    ['2025-02-01', 28],
    ['2026-09-01', 30],
    ['2026-12-01', 31],
  ] as const) {
    assert.equal(span(start, month(start, 1)), n)
    assert.equal(span(start, planEnd({ ...base(), start })), n - 1)
  }
  assert.equal(planEnd({ ...base(), kind: '15 days', start: '2024-02-26' }), '2024-03-11')
})
test('Paise, Indian grouping and decimal precision', () => {
  assert.equal(paise('0.10') + paise('0.2'), 30)
  assert.equal(money(paise('1234567.45')), '₹12,34,567.45')
  assert.throws(() => paise('0.005'))
})
test('Leave, provider cancellation and missed delivery are credited once', () => {
  const d = initial()
  d.plans = [base()]
  d.attendance = {
    '2024-02-01/am': 'Leave',
    '2024-02-01/pm': 'Present',
    '2024-02-02/am': 'Cancelled',
    '2024-02-02/pm': 'Missed delivery',
  }
  d.tx = [
    {
      id: 't',
      plan: '1',
      name: 'Mess',
      date: '2024-02-01',
      type: 'Expense',
      amount: 2500,
      category: 'Mess',
      account: '0',
    },
  ]
  const [a] = statements(d)
  assert.equal(a.used, 1)
  assert.equal(a.missed, 2)
  assert.equal(a.adjust, 3)
  assert.equal(a.refund, 7501)
  assert.equal(a.due, 0)
  assert.equal(balance(d, d.accounts[0]), -2500)
  d.plans[0].leave = false
  assert.equal(statements(d)[0].adjust, 2)
})
test('Prepaid packages stop at the next plan and carry forward once', () => {
  const d = initial()
  d.plans = [
    { ...base(), kind: 'Prepaid', policy: 'Carry forward' },
    { ...base(), id: '2', start: '2024-03-01', count: 1 },
  ]
  d.attendance = {
    '2024-02-02/am': 'Present',
    '2024-03-01/am': 'Present',
    '2024-03-02/am': 'Present',
    '2024-03-03/am': 'Present',
    '2024-03-04/am': 'Present',
    '2024-03-04/pm': 'Present',
  }
  const [one, two] = statements(d)
  assert.equal(one.end, '2024-02-29')
  assert.equal(one.used, 1)
  assert.equal(two.incoming, 3)
  assert.equal(two.extra, 7000)
})
test('Custom caps for refunds and carry-forward', () => {
  const d = initial()
  d.plans = [{ ...base(), refundRate: 1250 }]
  d.attendance = { '2024-02-01/am': 'Cancelled', '2024-02-02/pm': 'Leave' }
  assert.equal(statements(d)[0].refund, 2500)
  d.plans = [{ ...base(), policy: 'Carry forward', carryLimit: 1 }]
  assert.equal(statements(d)[0].carry, 1)
})
test('Transfers move funds without generating income or spending', () => {
  const d = initial()
  d.tx = [
    {
      name: 'Move',
      id: 't',
      category: 'Transfer',
      amount: 1250,
      account: '0',
      to: '2',
      type: 'Transfer',
      date: '2026-01-31',
    },
  ]
  assert.deepEqual(
    d.accounts.map((a) => balance(d, a)),
    [-1250, 0, 1250],
  )
  assert.equal(sumType(d.tx, 'Expense'), 0)
  assert.equal(sumType(d.tx, 'Income'), 0)
})
test('Recurring due dates clamp to short months and skip paid months', () => {
  const d = initial()
  d.recurring = [
    { name: 'Rent', id: 'r', account: '0', amount: 5000, category: 'Rent', start: '2024-01-31' },
  ]
  assert.equal(dueRules(d, '2024-02-28').length, 0)
  assert.equal(dueRules(d, '2024-02-29').length, 1)
  d.tx = [{ ...d.recurring[0], date: '2024-02-29', type: 'Expense', repeat: 'r' }]
  assert.equal(dueRules(d, '2024-02-29').length, 0)
})
test('Streaks ignore unscheduled days and keep an unfinished today open', () => {
  const h = {
    name: 'Reading',
    id: 'h',
    icon: 0,
    color: 0,
    start: '2024-02-01',
    week: [4],
    done: ['2024-02-01', '2024-02-08'],
  }
  assert.deepEqual(streak(h, '2024-02-15'), { n: 2, best: 2 })
  assert.deepEqual(streak(h, '2024-02-16'), { n: 0, best: 2 })
})
test('Skipped or missed doses leave stock untouched', () => {
  const d = initial(true)
  d.doses = {
    '2024-02-02/example/Morning': 'Skipped',
    '2024-02-02/example/Evening': 'Missed',
    '2024-02-03/example/Evening': 'Taken',
  }
  assert.equal(stock(d, 'example'), 13)
})
