import { useState } from 'react'
import { Plus, Landmark, History, HandCoins, PiggyBank, Repeat2, ChartPie, Tags } from 'lucide-react'
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip, BarChart, Bar, YAxis } from 'recharts'
import {
  type Data,
  type Tx,
  type Account,
  uid,
  month,
  fmt,
  last,
  paise,
  money,
  total,
  sumType,
  balance,
  outstanding,
  dueRules,
  recentItems,
} from './model'
import {
  type Api,
  useApp,
  Card,
  Row,
  Add,
  Link,
  Tabs,
  Empty,
  Meter,
  Period,
  Filter,
  matches,
  drop,
  put,
  field,
  select,
  amount,
  dayField,
  num,
} from './ui'
export function transaction(app: Api, old?: Tx, preset: Partial<Tx> = {}, quick = false) {
  const { form, d, change, today } = app,
    t = old ?? preset
  const linked = t.plan || t.supp || t.debt || t.repeat
  const loan = t.debt && t.id === t.debt
  const kind = t.type ?? 'Expense'
  const none = { id: 'none', name: 'Separate expense' }
  const forMess = (v: Record<string, string>) =>
    v.type === 'Expense' && v.category === 'Mess' && d.plans.length > 0
  const forStock = (v: Record<string, string>) =>
    v.type === 'Expense' && v.category === 'Supplements' && d.supps.length > 0
  // Never clone linked payments, transfers, loans, or automatic bill records.
  const recent = quick
    ? recentItems(d.tx, (a) => {
        if (
          a.type !== 'Expense' ||
          a.plan ||
          a.supp ||
          a.debt ||
          a.repeat ||
          ['Mess', 'Supplements'].includes(a.category)
        )
          return
        return JSON.stringify([a.name, a.amount, a.account, a.category])
      })
    : []
  form({
    focus: 'amount',
    more: quick ? ['type', 'name', 'date'] : undefined,
    moreLabel: 'Description, date & type',
    quick: recent.map((a) => ({
      label: a.name,
      detail: money(a.amount) + ' · ' + d.accounts.find((acc) => acc.id === a.account)?.name,
      run: () => {
        change((x) => x.tx.push({ ...a, id: uid(), date: today }))
        app.toast(a.name + ' · ' + money(a.amount) + ' added')
      },
    })),
    title: old
      ? 'Edit transaction'
      : t.supp
        ? 'Record purchase'
        : t.plan
          ? 'Mess payment'
          : t.debt
            ? 'Repayment'
            : kind === 'Expense'
              ? 'Add expense'
              : 'New transaction',
    info: linked
      ? 'This entry is shared with ' +
        (t.supp ? 'Supplements' : t.plan ? 'Mess' : t.repeat ? 'Recurring expenses' : 'Udhaar') +
        '.'
      : undefined,
    fields: [
      amount(t.amount),
      ...(t.supp ? [num('qty', 'Doses purchased', t.qty, 1)] : []),
      ...(linked ? [] : [select('type', 'Type', ['Expense', 'Income', 'Transfer'], kind)]),
      field('name', 'Description (optional)', t.name, 'text', true),
      select('account', 'Account', d.accounts, t.account ?? recent[0]?.account),
      ...(linked
        ? []
        : [
            {
              ...select('to', 'Destination account', d.accounts, t.to ?? d.accounts[1]?.id),
              show: (v: Record<string, string>) => v.type === 'Transfer',
            },
            {
              ...select('category', 'Category', d.categories, t.category ?? recent[0]?.category),
              show: (v: Record<string, string>) => v.type !== 'Transfer',
            },
            {
              ...select('plan', 'Apply payment to', [
                none,
                ...d.plans.map((p) => ({ id: p.id, name: p.name + ' · ' + p.start })),
              ]),
              show: forMess,
            },
            { ...select('supp', 'Add to stock', [none, ...d.supps]), show: forStock },
            {
              ...num('qty', 'Doses purchased', '', 1),
              show: (v: Record<string, string>) => forStock(v) && v.supp !== 'none',
            },
          ]),
      dayField(t.date ?? today),
    ],
    save: (v) => {
      const type = v.type || kind
      if (type === 'Transfer' && v.account === v.to) throw Error('Choose two different accounts.')
      const tx: Tx = {
        ...t,
        id: t.id ?? uid(),
        name: v.name || v.category || type,
        date: v.date,
        type,
        amount: paise(v.amount),
        category: linked ? t.category! : type === 'Transfer' ? 'Transfer' : v.category,
        account: v.account,
        to: type === 'Transfer' ? v.to : undefined,
        qty: t.supp ? +v.qty : undefined,
      }
      if (!linked && forMess(v) && v.plan !== 'none') tx.plan = v.plan
      if (!linked && forStock(v) && v.supp !== 'none') {
        tx.supp = v.supp
        tx.qty = +v.qty
      }
      if (t.debt) {
        const left = outstanding(d, t.debt)
        if (loan ? left + tx.amount - old!.amount < 0 : tx.amount > left + (old?.amount || 0))
          throw Error('Repayments cannot exceed the original amount.')
      }
      if (
        t.repeat &&
        d.tx.some((a) => a.id !== t.id && a.repeat === t.repeat && month(a.date) === month(tx.date))
      )
        throw Error('Already recorded this month.')
      change((x) => {
        put(x.tx, tx)
        if (loan) {
          const debt = x.debts.find((a) => a.id === t.debt)!
          debt.name = tx.name
          debt.date = tx.date
        }
      })
      if (quick) app.toast(money(tx.amount) + ' recorded')
    },
    remove: old
      ? () =>
          change((x) => {
            if (loan) {
              drop(x.debts, t.debt!)
              x.tx = x.tx.filter((a) => a.debt !== t.debt)
            } else drop(x.tx, old.id)
          })
      : undefined,
    warning: loan
      ? 'Remove the original amount and all its repayments?'
      : linked
        ? 'This removes the shared transaction from both views.'
        : undefined,
  })
}
function Spending() {
  const app = useApp(),
    { today, d, t } = app
  const tx = d.tx.filter((x) => x.type === 'Expense')
  const data = last(today, 7).map((s) => ({
    day: fmt(s, { weekday: 'short' }),
    spent:
      total(
        tx.filter((x) => x.date === s),
        (x) => x.amount,
      ) / 100,
  }))
  return (
    <div className="spending">
      <div className="spendnums">
        <div>
          <small>{t('Today')}</small>
          <b>
            {money(
              sumType(
                tx.filter((x) => x.date === today),
                'Expense',
              ),
            )}
          </b>
        </div>
        <div>
          <small>{t('This month')}</small>
          <b>
            {money(
              sumType(
                tx.filter((x) => month(x.date) === month(today)),
                'Expense',
              ),
            )}
          </b>
        </div>
      </div>
      <div className="plot">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, left: 15, right: 16, bottom: 0 }}>
            <defs>
              <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#8a6ee9" stopOpacity=".34" />
                <stop offset="1" stopColor="#9672ef" stopOpacity=".015" />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: 'var(--sub)' }}
              interval={0}
              tickMargin={8}
            />
            <Tooltip formatter={(v) => ['₹' + v, 'Spent']} />
            <Area
              isAnimationActive={false}
              type="monotone"
              dataKey="spent"
              stroke="#8661df"
              strokeWidth={2.7}
              fill="url(#area)"
              dot={{ r: 3.8, strokeWidth: 2, stroke: '#fff', fill: '#8561e2' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
export function TxList({ list }: { list: Tx[] }) {
  const app = useApp()
  return !list.length ? (
    <Empty>No transactions here.</Empty>
  ) : (
    <>
      {[...list]
        .reverse()
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((t) => (
          <Row
            key={t.id}
            title={t.name}
            sub={[
              fmt(t.date),
              t.category,
              app.d.accounts.find((a) => a.id === t.account)?.name,
              t.to && '→ ' + app.d.accounts.find((a) => a.id === t.to)?.name,
            ]
              .filter(Boolean)
              .join(' · ')}
            onClick={() => transaction(app, t)}
            end={
              <button
                onClick={() => transaction(app, t)}
                className={['Income', 'Received'].includes(t.type) ? 'green' : ''}
              >
                {['Income', 'Received'].includes(t.type) ? '+' : t.type === 'Transfer' ? '' : '−'}
                {money(t.amount)}
              </button>
            }
          />
        ))}
    </>
  )
}
function accountForm({ form, d, change }: Api, a?: Account) {
  form({
    title: a ? 'Edit account' : 'New account',
    fields: [
      field('name', 'Account name', a?.name),
      select('type', 'Type', ['Bank', 'Cash', 'UPI'], a?.type),
      amount(a?.opening ?? 0, 'Opening balance (₹)', 'opening', -999999999),
    ],
    save: (v) =>
      change((x) =>
        put(x.accounts, { id: a?.id ?? uid(), name: v.name, type: v.type, opening: paise(v.opening) }),
      ),
    remove: a
      ? () => {
          if (
            d.accounts.length === 1 ||
            d.tx.some((t) => t.to === a.id || t.account === a.id) ||
            d.recurring.some((t) => t.account === a.id)
          )
            throw Error('Keep at least one account. Only unused accounts can be removed.')
          change((x) => drop(x.accounts, a.id))
        }
      : undefined,
  })
}
function Ledger({ tx }: { tx: Tx[] }) {
  const app = useApp(),
    { d, change, form } = app
  const [q, search] = useState(''),
    [filter, set] = useState('All types')
  function category(name?: string) {
    form({
      title: name ? 'Edit category' : 'New category',
      fields: [field('name', 'Category', name)],
      save: (v) => {
        if ([...d.categories, 'All categories', 'Transfer', 'Udhaar'].includes(v.name))
          throw Error('Category already exists.')
        change((x) => {
          if (!name) x.categories.push(v.name)
          else {
            x.categories[x.categories.indexOf(name)] = v.name
            for (const t of [...x.tx, ...x.recurring]) if (t.category === name) t.category = v.name
            for (const b of x.budgets) if (b.name === name) b.name = v.name
          }
        })
      },
      remove: name
        ? () => {
            if (
              [...d.tx, ...d.recurring].some((a) => a.category === name) ||
              d.budgets.some((b) => b.name === name) ||
              d.categories.length === 1
            )
              throw Error('This category is in use.')
            change((x) => {
              x.categories = x.categories.filter((a) => a !== name)
            })
          }
        : undefined,
    })
  }
  return (
    <div className="two">
      <Card
        title="Transactions"
        icon={History}
        action={<Add label="Add transaction" onClick={() => transaction(app)} />}
      >
        <div className="between wrap mb-3">
          <Filter q={q} set={search} />
          <select value={filter} onChange={(e) => set(e.target.value)}>
            {['All types', 'Expense', 'Income', 'Transfer', 'Received', 'Sent'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <TxList
          list={tx.filter(
            (a) =>
              (filter === 'All types' || a.type === filter) &&
              matches(
                q,
                a.name,
                a.date,
                a.category,
                d.accounts.find((b) => b.id === a.account)?.name || '',
              ),
          )}
        />
      </Card>
      <div className="stack">
        <Card
          title="Accounts"
          icon={Landmark}
          action={<Add label="New account" onClick={() => accountForm(app)} />}
        >
          {d.accounts.map((a) => (
            <Row
              key={a.id}
              title={a.name}
              sub={a.type}
              onClick={() => accountForm(app, a)}
              end={money(balance(d, a))}
            />
          ))}
        </Card>
        <Card
          title="Categories"
          icon={Tags}
          action={<Add label="New category" onClick={() => category()} />}
        >
          <div className="actions">
            {d.categories.map((a) => (
              <button
                className="btn"
                key={a}
                disabled={['Mess', 'Supplements'].includes(a)}
                onClick={() => category(a)}
              >
                {a}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
function Planning({ s, tx }: { s: string; tx: Tx[] }) {
  const app = useApp(),
    { d, change, form, today } = app
  function budget(b?: Data['budgets'][number]) {
    form({
      title: 'Monthly budget',
      fields: [
        select('name', 'Category', ['All categories', ...d.categories], b?.name),
        amount(b?.amount),
      ],
      save: (v) => {
        if (d.budgets.some((a) => a.date === s && a.name === v.name && a.id !== b?.id))
          throw Error('Edit the existing budget for this month.')
        change((x) =>
          put(x.budgets, { name: v.name, id: b?.id ?? uid(), amount: paise(v.amount), date: s }),
        )
      },
      remove: b ? () => change((x) => drop(x.budgets, b.id)) : undefined,
    })
  }
  function goal(g?: Data['goals'][number]) {
    form({
      title: 'Savings goal',
      info: 'Track progress manually. Savings do not change your account balances.',
      fields: [
        field('name', 'Goal', g?.name),
        amount(g?.amount, 'Target (₹)'),
        amount(g?.saved ?? 0, 'Saved so far (₹)', 'saved', 0),
      ],
      save: (v) =>
        change((x) =>
          put(x.goals, {
            id: g?.id ?? uid(),
            name: v.name,
            amount: paise(v.amount),
            saved: paise(v.saved),
          }),
        ),
      remove: g ? () => change((x) => drop(x.goals, g.id)) : undefined,
    })
  }
  function repeat(a?: Data['recurring'][number]) {
    form({
      title: 'Recurring expense',
      info: 'Due monthly on this date or the last day of a shorter month. Confirm each payment to record it.',
      fields: [
        field('name', 'Description', a?.name),
        amount(a?.amount),
        select('category', 'Category', d.categories, a?.category),
        select('account', 'Account', d.accounts, a?.account),
        dayField(a?.start, true),
      ],
      save: (v) =>
        change((x) =>
          put(x.recurring, {
            id: a?.id ?? uid(),
            name: v.name,
            start: v.date,
            account: v.account,
            category: v.category,
            amount: paise(v.amount),
          }),
        ),
      remove: a ? () => change((x) => drop(x.recurring, a.id)) : undefined,
    })
  }
  const budgets = d.budgets.filter((b) => b.date === s)
  return (
    <div className="two">
      <div className="stack">
        <Card
          title="Monthly budgets"
          icon={ChartPie}
          action={<Add label="Add budget" onClick={() => budget()} />}
        >
          {!budgets.length && <Empty>Set a spending limit for this month.</Empty>}
          {budgets.map((b) => {
            const spent = sumType(
              tx.filter((t) => b.name === 'All categories' || b.name === t.category),
              'Expense',
            )
            return (
              <div key={b.id}>
                <Row
                  title={b.name}
                  onClick={() => budget(b)}
                  sub={money(spent) + ' of ' + money(b.amount)}
                  end={spent > b.amount ? 'Over budget' : ''}
                />
                <Meter v={spent} max={b.amount} />
              </div>
            )
          })}
        </Card>
        <Card
          title="Savings goals"
          icon={PiggyBank}
          action={<Add label="New goal" onClick={() => goal()} />}
        >
          {!d.goals.length && <Empty>Start a savings goal.</Empty>}
          {d.goals.map((g) => (
            <div key={g.id}>
              <Row
                title={g.name}
                sub={money(g.saved) + ' of ' + money(g.amount)}
                onClick={() => goal(g)}
              />
              <Meter v={g.saved} max={g.amount} />
            </div>
          ))}
        </Card>
      </div>
      <Card
        title="Recurring expenses"
        icon={Repeat2}
        action={<Add label="Recurring expense" onClick={() => repeat()} />}
      >
        {!d.recurring.length && <Empty>Keep track of monthly bills.</Empty>}
        {d.recurring.map((r) => (
          <Row
            key={r.id}
            onClick={() => repeat(r)}
            title={r.name}
            sub={money(r.amount) + ' · Monthly from ' + r.start}
            end={
              dueRules(d, today).includes(r) ? (
                <button
                  className="btn"
                  onClick={() =>
                    transaction(app, undefined, {
                      name: r.name,
                      account: r.account,
                      amount: r.amount,
                      category: r.category,
                      repeat: r.id,
                    })
                  }
                >
                  Pay now
                </button>
              ) : (
                <small>Up to date</small>
              )
            }
          />
        ))}
      </Card>
    </div>
  )
}
function Debts() {
  const app = useApp(),
    { d, form, change } = app
  function add() {
    form({
      title: 'New udhaar',
      fields: [
        field('name', 'Person'),
        select('type', 'Direction', ['I lent', 'I borrowed']),
        amount(),
        select('account', 'Account', d.accounts),
        dayField(),
      ],
      save: (v) =>
        change((x) => {
          const id = uid(),
            lent = v.type === 'I lent'
          x.debts.push({ id, name: v.name, lent, date: v.date })
          x.tx.push({
            id,
            debt: id,
            account: v.account,
            type: lent ? 'Sent' : 'Received',
            date: v.date,
            amount: paise(v.amount),
            name: v.name,
            category: 'Udhaar',
          })
        }),
    })
  }
  return (
    <Card title="Udhaar" icon={HandCoins} action={<Add label="New udhaar" onClick={add} />}>
      <p>Loans and repayments update balances separately from income and spending.</p>
      {d.debts.map((a) => {
        const left = outstanding(d, a.id)
        return (
          <div key={a.id} className="mt-5">
            <div className="between">
              <h3>
                {a.name} · {left ? (a.lent ? 'Owes you ' : 'You owe ') + money(left) : 'Settled'}
              </h3>
              {left > 0 && (
                <button
                  className="btn"
                  onClick={() =>
                    transaction(app, undefined, {
                      name: a.name + ' repayment',
                      amount: left,
                      debt: a.id,
                      type: a.lent ? 'Received' : 'Sent',
                      category: 'Udhaar',
                    })
                  }
                >
                  Repay
                </button>
              )}
            </div>
            <TxList list={d.tx.filter((t) => t.debt === a.id)} />
          </div>
        )
      })}
    </Card>
  )
}
export default function Money() {
  const app = useApp(),
    { tab, d, today } = app,
    [s, set] = useState(month(today))
  const tx = d.tx.filter((a) => month(a.date) === s)
  const data = d.categories
    .map((name) => ({
      name,
      Spent:
        sumType(
          tx.filter((a) => a.category === name),
          'Expense',
        ) / 100,
    }))
    .filter((a) => a.Spent)
  const income = sumType(tx, 'Income'),
    spent = sumType(tx, 'Expense')
  return (
    <>
      <Tabs items={['Overview', 'Transactions', 'Budgets & goals', 'Udhaar']} />
      <div className="between wrap">
        {tab !== 3 && <Period monthly future value={s} set={set} />}
        <button
          className="btn primary"
          onClick={() =>
            transaction(app, undefined, { date: s === month(today) || s > today ? today : s })
          }
        >
          <Plus size={17} />
          Add transaction
        </button>
      </div>
      {tab === 0 ? (
        <>
          <div className="summary">
            {[
              ['Balance', money(total(d.accounts, (a) => balance(d, a)))],
              ['Monthly income', money(income)],
              ['Monthly spending', money(spent)],
              ['Net income', money(income - spent)],
            ].map(([l, v]) => (
              <div key={l}>
                <small>{l}</small>
                <b>{v}</b>
              </div>
            ))}
          </div>
          <div className="two">
            <Card title="Spending by category" icon={ChartPie}>
              {data.length ? (
                <ResponsiveContainer width="100%" height={Math.max(180, data.length * 40)}>
                  <BarChart data={data} layout="vertical">
                    <XAxis type="number" hide />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={94}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--sub)', fontSize: 12 }}
                    />
                    <Tooltip formatter={(v) => '₹' + v} />
                    <Bar
                      isAnimationActive={false}
                      dataKey="Spent"
                      fill="#8063dc"
                      radius={5}
                      barSize={22}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Empty>No expenses recorded.</Empty>
              )}
            </Card>
            <Card title="Recent transactions" action={<Link page={2} tab={1} />}>
              <TxList list={[...tx].sort((a, b) => a.date.localeCompare(b.date)).slice(-6)} />
            </Card>
          </div>
          {s === month(today) && (
            <details className="disclosure">
              <summary>Spending over the last 7 days</summary>
              <Spending />
            </details>
          )}
        </>
      ) : tab === 1 ? (
        <Ledger tx={tx} />
      ) : tab === 2 ? (
        <Planning s={s} tx={tx} />
      ) : (
        <Debts />
      )}
    </>
  )
}
