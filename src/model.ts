export const uid = () => crypto.randomUUID()
const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d = new Date()) =>
  d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
export const date = (s: string) => new Date(s + 'T12:00:00')
export function shift(s: string, n: number) {
  const d = date(s)
  d.setDate(d.getDate() + n)
  return iso(d)
}
export function month(s: string, n = 0) {
  const d = date(s.slice(0, 7) + '-01')
  d.setMonth(d.getMonth() + n)
  return iso(d)
}
export const span = (from: string, to: string) => Math.round((+date(to) - +date(from)) / 86400000)
export const days = (start: string, n: number) => Array.from({ length: n }, (_, i) => shift(start, i))
export const last = (s: string, n: number) => days(shift(s, 1 - n), n)
export const fmt = (
  s: string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' },
) => date(s).toLocaleDateString('en-IN', options)
export const money = (n: number) =>
  '₹' +
  (n / 100).toLocaleString('en-IN', { minimumFractionDigits: n % 100 ? 2 : 0, maximumFractionDigits: 2 })
export function paise(s: string) {
  if (!/^-?\d+(\.\d{1,2})?$/.test(s) || Math.abs(+s) > 999999999)
    throw Error('Use an amount up to ₹99,99,99,999 with at most two decimal places.')
  const [r, p = ''] = s.replace('-', '').split('.')
  return (s.startsWith('-') ? -1 : 1) * (+r * 100 + +p.padEnd(2, '0'))
}
export const total = <T>(arr: T[], f: (a: T) => number) => arr.reduce((n, a) => n + f(a), 0)
export type Item = { id: string; name: string }
export type Habit = Item & { icon: number; color: number; start: string; week: number[]; done: string[] }
export type Account = Item & { type: string; opening: number }
export type Tx = Item & {
  date: string
  type: string
  account: string
  to?: string
  amount: number
  category: string
  plan?: string
  supp?: string
  qty?: number
  debt?: string
  repeat?: string
}
export type Plan = Item & {
  start: string
  kind: string
  price: number
  count: number
  policy: string
  carryLimit?: number
  refundRate?: number
  leave: boolean
  slots: Slot[]
}
export type Slot = Item & { rate: number }
export type Supplement = Item & {
  dose: string
  times: string[]
  stock: number
  low: number
  start: string
}
export const times = ['Morning', 'Afternoon', 'Evening']
export const statuses = ['Present', 'Leave', 'Cancelled', 'Missed delivery', 'Absent']
// Stop after a few matches so opening a shortcut stays inexpensive as history grows.
export function recentItems<T>(records: T[], key: (item: T) => string | undefined) {
  const selected: T[] = []
  const seen = new Set<string>()
  for (let i = records.length - 1; i >= 0 && selected.length < 3; i--) {
    const record = records[i],
      k = key(record)
    if (k === undefined || seen.has(k)) continue
    selected.push(record)
    seen.add(k)
  }
  return selected
}
export const sections = ['Today', 'Habits', 'Money', 'Food']
export const widgets = ['Habits', 'Spending', 'Tasks', 'Meals', 'Study & sleep', 'Supplements']
export type Data = {
  version: 1
  demo: boolean
  name: string
  theme: string
  hindi: boolean
  hidden: string[]
  habits: Habit[]
  hours: Record<string, { study: number; sleep: number }>
  tasks: (Item & { date: string; done: boolean; time: string; reminder: boolean })[]
  commitment: string
  since: string
  goal: number
  notes: (Item & { date: string; trigger: string; restart: boolean })[]
  accounts: Account[]
  tx: Tx[]
  categories: string[]
  budgets: (Item & { amount: number; date: string })[]
  goals: (Item & { amount: number; saved: number })[]
  debts: (Item & { date: string; lent: boolean })[]
  recurring: (Item & { start: string; category: string; amount: number; account: string })[]
  slots: Slot[]
  plans: Plan[]
  attendance: Record<string, string>
  foods: (Item & { date: string; meal: string; portion: string; kcal: string; protein: string })[]
  water: Record<string, number>
  supps: Supplement[]
  doses: Record<string, string>
}
export const eligible = (h: Habit, s: string) => s >= h.start && h.week.includes(date(s).getDay())
export function streak(h: Habit, s: string) {
  let n = 0,
    best = 0
  const completed = new Set(h.done)
  for (let d = h.start; d <= s; d = shift(d, 1))
    if (eligible(h, d)) {
      if (completed.has(d)) best = Math.max(best, ++n)
      else if (d !== s) n = 0
    }
  return { n, best }
}
export const sumType = (tx: Tx[], t: string) =>
  total(
    tx.filter((x) => x.type === t),
    (x) => x.amount,
  )
export const balance = (d: Data, a: Account) =>
  a.opening +
  total(d.tx, (t) =>
    t.account === a.id
      ? (t.type === 'Income' || t.type === 'Received' ? 1 : -1) * t.amount
      : t.to === a.id
        ? t.amount
        : 0,
  )
export const outstanding = (d: Data, id: string) =>
  total(
    d.tx.filter((t) => t.debt === id),
    (t) => t.amount * (t.id === id ? 1 : -1),
  )
export const stock = (d: Data, id: string) =>
  d.supps.find((x) => x.id === id)!.stock +
  total(
    d.tx.filter((x) => x.supp === id),
    (x) => x.qty || 0,
  ) -
  Object.entries(d.doses).filter(([k, v]) => k.split('/')[1] === id && v === 'Taken').length
export const planEnd = (p: Plan) =>
  p.kind === 'Monthly'
    ? shift(month(p.start, 1), -1)
    : p.kind === '15 days'
      ? shift(p.start, 14)
      : '9999-12-31'
export const ordered = (d: Data) => [...d.plans].sort((a, b) => a.start.localeCompare(b.start))
export function planAt(d: Data, s: string) {
  const p = ordered(d)
    .filter((x) => x.start <= s)
    .pop()
  return p && planEnd(p) >= s ? p : undefined
}
export const slotsAt = (d: Data, s: string) => planAt(d, s)?.slots || d.slots
export function statements(d: Data) {
  const list = ordered(d)
  let carry = 0
  return list.map((p, i) => {
    const next = list[i + 1],
      end = p.kind === 'Prepaid' && next ? shift(next.start, -1) : planEnd(p)
    let used = 0,
      adjust = 0,
      extra = 0,
      missed = 0
    const available = p.count + carry
    for (const [key, v] of Object.entries(d.attendance).sort()) {
      const [s, id] = key.split('/')
      const slot = p.slots.find((a) => a.id === id)
      if (s < p.start || s > end || !slot) continue
      if (v === 'Present' || v === 'Absent' || (v === 'Leave' && !p.leave)) {
        if (++used > available) extra += slot.rate
      } else if (v === 'Leave' || v === 'Cancelled' || v === 'Missed delivery') {
        adjust++
        if (v !== 'Leave') missed++
      }
    }
    const paid = total(
      d.tx.filter((t) => t.plan === p.id),
      (t) => t.amount,
    )
    const remaining = Math.max(0, available - used)
    const credits = Math.min(remaining, adjust)
    // Round once per statement to the nearest paise using integer arithmetic.
    const count = BigInt(p.count)
    const average = Number((BigInt(p.price) * BigInt(Math.min(credits, p.count)) + count / 2n) / count)
    const refund =
      p.policy === 'Refund'
        ? Math.min(p.price, p.refundRate === undefined ? average : p.refundRate * credits)
        : 0
    const incoming = carry
    carry = p.policy === 'Carry forward' ? Math.min(remaining, p.carryLimit ?? remaining) : 0
    return {
      p,
      end,
      available,
      used,
      adjust,
      paid,
      extra,
      refund,
      remaining,
      due: p.price + extra - refund - paid,
      incoming,
      carry,
      missed,
    }
  })
}
export const dueRules = (d: Data, s: string) =>
  d.recurring.filter(
    (r) =>
      r.start <= s &&
      Math.min(+r.start.slice(-2), +shift(month(s, 1), -1).slice(-2)) <= +s.slice(-2) &&
      !d.tx.some((t) => t.repeat === r.id && month(t.date) === month(s)),
  )
export function initial(demo = false, name = 'Student', s = iso()): Data {
  const slots = [
    { id: 'am', name: 'Morning', rate: 6000 },
    { id: 'pm', name: 'Night', rate: 7000 },
  ]
  const d: Data = {
    version: 1,
    demo,
    name: demo ? 'Aarav Sharma' : name,
    theme: 'AMOLED',
    hidden: [],
    hindi: false,
    habits: [],
    hours: {},
    tasks: [],
    commitment: '',
    since: s,
    goal: 21,
    notes: [],
    accounts: ['Cash', 'Bank', 'UPI'].map((type, i) => ({
      id: String(i),
      name: type,
      type,
      opening: demo ? [120000, 650000, 250000][i] : 0,
    })),
    tx: [],
    categories: [
      'Food',
      'Travel',
      'Shopping',
      'Education',
      'Groceries',
      'Mess',
      'Supplements',
      'Rent',
      'Allowance',
      'Other',
    ],
    budgets: [],
    goals: [],
    debts: [],
    recurring: [],
    slots,
    plans: [],
    attendance: {},
    foods: [],
    water: {},
    supps: [],
    doses: {},
  }
  if (!demo) return d
  const start = month(s)
  d.habits = ['Wake up early', 'Meditation', 'Workout', 'Read 20 pages', 'Study'].map((name, i) => ({
    name,
    id: uid(),
    icon: i,
    color: i,
    start: shift(s, -230),
    week: [0, 1, 2, 3, 4, 5, 6],
    done: last(s, 231).filter((day, j) =>
      day === s
        ? i < 3
        : 230 - j <= [12, 8, 5, 15, 6][i] ||
          (230 - j !== [13, 9, 6, 16, 7][i] && (j * 31 + i * 13) % 17 > [3, 4, 5, 3, 6][i]),
    ),
  }))
  d.foods.push({
    id: uid(),
    name: 'Poha',
    date: s,
    meal: 'Breakfast',
    portion: '1 bowl',
    kcal: '',
    protein: '',
  })
  d.hours[s] = { study: 2.5, sleep: 7 }
  d.tasks = ['Complete DSA assignment', 'Buy groceries', 'Revise lecture notes', 'Submit exam form'].map(
    (name, i) => ({
      id: uid(),
      name,
      date: s,
      time: ['', '18:00', '', '20:00'][i],
      done: i === 2,
      reminder: i === 3,
    }),
  )
  d.plans = [
    {
      id: 'mess',
      name: 'Campus tiffin',
      start,
      kind: 'Monthly',
      price: 300000,
      count: span(start, month(s, 1)) * 2,
      slots,
      policy: 'Carry forward',
      leave: true,
    },
  ]
  for (const day of days(start, span(start, s)))
    for (const slot of slots) d.attendance[day + '/' + slot.id] = 'Present'
  d.attendance[s + '/am'] = 'Present'
  d.tx = last(s, 7).map((date, i) => ({
    id: uid(),
    date,
    category: i % 2 ? 'Groceries' : 'Food',
    account: '2',
    amount: [120, 280, 165, 380, 190, 310, 245][i] * 100,
    type: 'Expense',
    name: i % 2 ? 'Groceries' : 'Canteen',
  }))
  d.tx.push({
    id: uid(),
    date: start,
    name: 'Monthly allowance',
    category: 'Allowance',
    account: '1',
    type: 'Income',
    amount: 800000,
  })
  if (s.slice(-2) !== '01')
    d.tx.push({
      id: uid(),
      date: start,
      name: 'Campus tiffin',
      category: 'Mess',
      account: '1',
      type: 'Expense',
      amount: 300000,
      plan: 'mess',
    })
  d.budgets = [{ id: uid(), name: 'All categories', amount: 1000000, date: start }]
  d.supps = [
    {
      id: 'example',
      name: 'Sample supplement',
      dose: 'Example routine',
      times: ['Evening'],
      stock: 14,
      low: 3,
      start: s,
    },
  ]
  return d
}
