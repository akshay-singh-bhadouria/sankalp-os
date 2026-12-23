import { useState } from 'react'
import {
  Utensils,
  Sunrise,
  Moon,
  ClipboardList,
  CalendarDays,
  Plus,
  Pill,
  GlassWater,
  Apple,
  Minus,
  Check,
  ChevronRight,
  Pencil,
  History,
} from 'lucide-react'
import {
  type Data,
  recentItems,
  type Plan,
  type Slot,
  type Supplement,
  uid,
  slotsAt,
  statuses,
  times,
  statements,
  planEnd,
  stock,
  month,
  date,
  days,
  last,
  fmt,
  span,
  money,
  paise,
  total,
} from './model'
import {
  type Api,
  useApp,
  Card,
  Row,
  Icon,
  Add,
  Tabs,
  Empty,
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
import { transaction, TxList } from './Money'

function mark({ change }: Api, day: string, slot: Slot, value: string) {
  change((x) => {
    const k = day + '/' + slot.id
    if (value) x.attendance[k] = value
    else delete x.attendance[k]
  })
}
export function Meals({ day, compact = false }: { day: string; compact?: boolean }) {
  const app = useApp(),
    { d, change } = app
  const slots = slotsAt(d, day)
  const { t } = app
  if (compact)
    return (
      <div className="tiffin">
        <h2>{t('Tiffin')}</h2>
        <div className="tiffinSlots">
          {slots.map((a, i) => {
            const value = d.attendance[day + '/' + a.id] || '',
              done = value === 'Present'
            const I = i === 0 ? Sunrise : Moon
            return (
              <button
                key={a.id}
                aria-label={'Mark ' + a.name + ' tiffin'}
                aria-pressed={done}
                onClick={() => mark(app, day, a, done ? '' : 'Present')}
              >
                <I className={i === 0 ? 'sun' : 'violet'} size={24} />
                <span>
                  <strong>{t(a.name)}</strong>
                  <small>{t(value || 'Mark present')}</small>
                </span>
                <span className={'check ' + (done ? 'checked' : '')}>{done && <Check size={14} />}</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  return (
    <Card
      title="Meal attendance"
      icon={Utensils}
      action={
        <button
          className="btn"
          onClick={() =>
            change((x) =>
              slots.forEach((a) => {
                x.attendance[day + '/' + a.id] = 'Leave'
              }),
            )
          }
        >
          Full-day leave
        </button>
      }
    >
      <div>
        {slots.map((a, i) => {
          const value = d.attendance[day + '/' + a.id] || ''
          const glyph = i === 0 ? <Sunrise className="sun" /> : <Moon className="violet" />
          return (
            <Row
              key={a.id}
              title={
                <span className="flex items-center gap-2">
                  {glyph}
                  {a.name}
                </span>
              }
              sub={money(a.rate) + ' per extra meal'}
              end={
                <select
                  aria-label={a.name}
                  value={value}
                  onChange={(e) => mark(app, day, a, e.target.value)}
                >
                  <option value="">Unmarked</option>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              }
            />
          )
        })}
      </div>
      <p className="mt-3">
        Use Leave for a single slot. Absent is a chargeable no-show. Cancelled means the provider
        cancelled.
      </p>
    </Card>
  )
}
function planForm({ d, form, change }: Api, day: string, p?: Plan) {
  form({
    title: p ? 'Edit package' : 'New package',
    more: p ? undefined : ['policy', 'carryLimit', 'refundRate', 'leave'],
    moreLabel: 'Carry-forward, refunds & leave',
    info: 'Monthly plans cover a calendar month. Prepaid plans run until the next package starts.',
    fields: [
      field('name', 'Provider or package', p?.name),
      select('kind', 'Package', ['Monthly', '15 days', 'Prepaid'], p?.kind),
      { ...dayField(p?.start ?? day, true), label: 'Start date (any day for monthly)' },
      amount(p?.price, 'Package price (₹)', 'price', 0),
      { ...num('count', 'Included meals (blank for slots × days)', p?.count, 1), optional: true },
      select('policy', 'At close', ['Carry forward', 'Refund', 'No adjustment'], p?.policy),
      {
        ...num('carryLimit', 'Maximum meals to carry (blank for all)', p?.carryLimit),
        optional: true,
        show: (v) => v.policy === 'Carry forward',
      },
      {
        ...amount(p?.refundRate, 'Credit per eligible meal (₹, blank for average)', 'refundRate', 0),
        optional: true,
        show: (v) => v.policy === 'Refund',
      },
      select(
        'leave',
        'Personal leave',
        ['Eligible', 'Chargeable'],
        p?.leave === false ? 'Chargeable' : 'Eligible',
      ),
      ...(p ? [select('slots', 'Meal slots', ['Keep original slots', 'Use current defaults'])] : []),
    ],
    save: (v) => {
      const start = v.kind === 'Monthly' ? month(v.date) : v.date,
        slots = p && v.slots === 'Keep original slots' ? p.slots : d.slots
      if (v.kind === 'Prepaid' && !v.count) throw Error('Enter the prepaid meal count.')
      const plan: Plan = {
        id: p?.id ?? uid(),
        name: v.name,
        start,
        kind: v.kind,
        price: paise(v.price),
        count: +v.count || slots.length * (v.kind === 'Monthly' ? span(start, month(start, 1)) : 15),
        slots: structuredClone(slots),
        policy: v.policy,
        carryLimit: v.policy === 'Carry forward' && v.carryLimit ? +v.carryLimit : undefined,
        refundRate: v.policy === 'Refund' && v.refundRate ? paise(v.refundRate) : undefined,
        leave: v.leave === 'Eligible',
      }
      if (
        d.plans.some(
          (a) =>
            a.id !== plan.id &&
            (a.start === start ||
              (a.start < start && a.kind !== 'Prepaid' && planEnd(a) >= start) ||
              (a.start > start && plan.kind !== 'Prepaid' && planEnd(plan) >= a.start)),
        )
      )
        throw Error('This overlaps another package.')
      change((x) => put(x.plans, plan))
    },
    remove: p
      ? () => {
          if (d.tx.some((a) => a.plan === p.id)) throw Error('Remove linked payments first.')
          change((x) => drop(x.plans, p.id))
        }
      : undefined,
  })
}
function slotForm({ form, d, change }: Api, a?: Slot) {
  form({
    title: 'Meal slot',
    info: 'Applies to unpackaged days and new packages. Edit an existing package to use updated slots.',
    fields: [field('name', 'Name', a?.name), amount(a?.rate, 'Rate per extra meal (₹)', 'rate', 0)],
    save: (v) => change((x) => put(x.slots, { id: a?.id ?? uid(), name: v.name, rate: paise(v.rate) })),
    remove: a
      ? () => {
          if (d.slots.length <= 1 || Object.keys(d.attendance).some((k) => k.endsWith('/' + a.id)))
            throw Error('Keep at least one slot. Slots with attendance cannot be deleted.')
          change((x) => drop(x.slots, a.id))
        }
      : undefined,
  })
}
function Mess() {
  const app = useApp(),
    { today, d } = app,
    [day, set] = useState(today)
  const start = month(day),
    range = days(start, span(start, month(day, 1))),
    end = range.at(-1)!
  const plans = statements(d).filter((a) => a.p.start <= end && a.end >= start)
  return (
    <>
      <div className="between wrap">
        <Period value={day} set={set} future />
        <button className="btn primary" onClick={() => planForm(app, day)}>
          <Plus size={16} />
          New package
        </button>
      </div>
      <div className="two">
        <div className="stack">
          <Meals day={day} />
          <details className="disclosure">
            <summary>Attendance calendar</summary>
            <Card
              title="Monthly attendance"
              icon={CalendarDays}
              action={<Period value={start} monthly future set={set} />}
            >
              <div className="calendar">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => (
                  <small className="text-center" key={label}>
                    {label}
                  </small>
                ))}
                {range.map((s) => {
                  const slots = slotsAt(d, s)
                  const states = slots.map((a) => d.attendance[s + '/' + a.id])
                  return (
                    <button
                      style={s === start ? { gridColumnStart: date(s).getDay() + 1 } : undefined}
                      title={states.join(' / ')}
                      className={s === day ? 'chosen' : ''}
                      key={s}
                      onClick={() => set(s)}
                    >
                      {+s.slice(-2)}
                      <div>
                        {states.map((state, i) => (
                          <i
                            key={i}
                            style={{
                              background: ['#21ad78', '#edaf47', '#ef7272', '#ef7272', '#ac87e9'][
                                statuses.indexOf(state)
                              ],
                            }}
                          />
                        ))}
                      </div>
                    </button>
                  )
                })}
              </div>
              <div className="actions mt-3">
                {statuses.map((status) => (
                  <small key={status}>
                    {status} ·{' '}
                    {total(
                      range,
                      (s) => slotsAt(d, s).filter((a) => d.attendance[s + '/' + a.id] === status).length,
                    )}
                  </small>
                ))}
              </div>
            </Card>
          </details>
          <details className="disclosure">
            <summary>Meal slots & rates</summary>
            <Card
              title="Default meal slots"
              action={<Add label="Add meal slot" onClick={() => slotForm(app)} />}
            >
              {d.slots.map((a) => (
                <Row
                  key={a.id}
                  title={a.name}
                  sub={money(a.rate)}
                  onClick={() => slotForm(app, a)}
                  end={<Icon icon={Pencil} label="Edit slot" onClick={() => slotForm(app, a)} />}
                />
              ))}
            </Card>
          </details>
        </div>
        <div className="stack">
          <Card title="Monthly statement" icon={ClipboardList}>
            <Row
              title="Payments this month"
              end={money(
                total(
                  d.tx.filter((t) => t.plan && month(t.date) === start),
                  (t) => t.amount,
                ),
              )}
            />
            {!plans.length && (
              <Empty>
                Add a package to track tiffins and payments for {fmt(start, { month: 'long' })}.
              </Empty>
            )}
            {plans.map(
              ({ p, end, remaining, used, incoming, paid, extra, adjust, refund, due, carry }) => (
                <div className="statement" key={p.id}>
                  <Row
                    title={p.name}
                    sub={p.kind + ' · ' + fmt(p.start) + (end !== '9999-12-31' ? ' – ' + fmt(end) : '')}
                    onClick={() => planForm(app, day, p)}
                    end={
                      <Icon icon={Pencil} label="Edit package" onClick={() => planForm(app, day, p)} />
                    }
                  />
                  <div className="split">
                    <div className="tile">
                      <small>Tiffins left</small>
                      <b>{remaining}</b>
                    </div>
                    <div className="tile">
                      <small>{due < 0 ? 'Credit' : 'Outstanding'}</small>
                      <b>{money(Math.abs(due))}</b>
                    </div>
                  </div>
                  <Row
                    title="Full package"
                    sub={p.count + ' included + ' + incoming + ' carried in · ' + used + ' used'}
                    end={money(p.price)}
                  />
                  <Row title="Extra meals" end={money(extra)} />
                  <Row
                    title="Eligible adjustments"
                    sub={adjust + ' eligible slots · ' + p.policy}
                    end={
                      p.policy === 'Refund'
                        ? money(refund)
                        : p.policy === 'Carry forward'
                          ? carry + ' meals'
                          : '—'
                    }
                  />
                  <p>
                    {p.policy === 'Refund'
                      ? p.refundRate === undefined
                        ? 'Credits use the average package price.'
                        : money(p.refundRate) + ' per eligible unused meal.'
                      : p.policy === 'Carry forward'
                        ? p.carryLimit === undefined
                          ? 'All unused meals carry into the next package.'
                          : 'Up to ' + p.carryLimit + ' unused meals carry over.'
                        : 'Unused meals expire at close.'}{' '}
                    {p.leave ? 'Leave is eligible.' : 'Leave is charged.'}
                  </p>
                  <Row title="Paid" end={money(paid)} />
                  <button
                    className="btn primary"
                    onClick={() =>
                      transaction(app, undefined, {
                        name: p.name,
                        plan: p.id,
                        category: 'Mess',
                        amount: due > 0 ? due : undefined,
                      })
                    }
                  >
                    Record payment
                  </button>
                  <TxList list={d.tx.filter((a) => a.plan === p.id)} />
                </div>
              ),
            )}
          </Card>
          <details className="disclosure">
            <summary>Package history</summary>
            <Card title="Package history" icon={History}>
              {statements(d)
                .reverse()
                .map(({ p, paid }) => (
                  <Row
                    key={p.id}
                    title={p.name}
                    sub={p.start + ' · ' + money(paid) + ' paid'}
                    onClick={() => set(p.start)}
                    end={
                      <Icon icon={ChevronRight} label="View statement" onClick={() => set(p.start)} />
                    }
                  />
                ))}
            </Card>
          </details>
        </div>
      </div>
    </>
  )
}
export function foodForm(
  app: Api,
  day: string,
  a?: Data['foods'][number],
  set?: (date: string) => void,
) {
  const { form, d, change, today } = app,
    quick = !set && !a
  const hour = new Date().getHours()
  const meal = hour < 11 ? 'Breakfast' : hour < 16 ? 'Lunch' : hour < 18 ? 'Snack' : 'Dinner'
  const recent = quick ? recentItems(d.foods, (f) => JSON.stringify([f.name, f.portion])) : []
  form({
    title: quick ? 'Log food' : 'Food diary',
    focus: 'name',
    more: a ? undefined : ['date', 'kcal', 'protein'],
    moreLabel: 'Date & nutrition',
    quick: recent.map((f) => ({
      label: f.name,
      detail: f.portion + ' · ' + meal,
      run: () => {
        change((x) => x.foods.push({ ...f, id: uid(), date: today, meal }))
        app.toast(f.name + ' logged')
      },
    })),
    info: !quick && 'Optional nutrition values are for the whole logged portion.',
    fields: [
      {
        ...field('name', 'Food', a?.name),
        hints: [
          'Dal chawal',
          'Poha',
          'Idli',
          'Roti',
          'Sabzi',
          'Paneer',
          'Dosa',
          'Rajma',
          'Khichdi',
          'Curd',
          'Upma',
          'Chai',
        ],
      },
      field('portion', 'Portion', a?.portion ?? '1 bowl'),
      { ...field('meal', 'Meal', a?.meal ?? meal) },
      dayField(a?.date ?? day),
      { ...num('kcal', 'Energy (kcal, optional)', a?.kcal, 0, 0.01), optional: true },
      { ...num('protein', 'Protein (g, optional)', a?.protein, 0, 0.01), optional: true },
    ],
    save: (v) => {
      change((x) =>
        put(x.foods, {
          id: a?.id ?? uid(),
          name: v.name,
          portion: v.portion,
          meal: v.meal,
          date: v.date,
          kcal: v.kcal,
          protein: v.protein,
        }),
      )
      set?.(v.date)
      if (quick) app.toast(v.name + ' logged')
    },
    remove: a ? () => change((x) => drop(x.foods, a.id)) : undefined,
  })
}
function Diet() {
  const app = useApp(),
    { d, change, today, form } = app,
    [day, set] = useState(today),
    [q, search] = useState('')
  const food = d.foods.filter((a) => a.date === day),
    water = d.water[day] || 0
  const log = (a?: Data['foods'][number]) => foodForm(app, day, a, set)
  return (
    <>
      <div className="between wrap">
        <Period value={day} set={set} />
        <button onClick={() => log()} className="btn primary">
          <Plus size={16} />
          Log food
        </button>
      </div>
      <div className="two">
        <div className="stack">
          <Card title="Food diary" icon={Apple} action={<Filter q={q} set={search} />}>
            {food
              .filter((a) => matches(q, a.name, a.meal))
              .map((a) => (
                <Row
                  key={a.id}
                  title={a.name}
                  sub={[
                    a.meal,
                    a.portion,
                    a.kcal && a.kcal + ' kcal',
                    a.protein && a.protein + ' g protein',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  onClick={() => log(a)}
                />
              ))}
            {!food.length && <Empty>Add a meal or snack to your diary.</Empty>}
            {food.some((a) => a.kcal || a.protein) && (
              <p>
                Recorded values · {total(food, (a) => +a.kcal).toFixed(1)} kcal ·{' '}
                {total(food, (a) => +a.protein).toFixed(1)} g protein
              </p>
            )}
          </Card>
          <Card title="Water intake" icon={GlassWater}>
            <div className="between">
              <Icon
                icon={Minus}
                label="Remove 250 ml"
                onClick={() =>
                  change((x) => {
                    x.water[day] = Math.max(0, water - 250)
                  })
                }
              />
              <button
                className="btn"
                onClick={() =>
                  form({
                    title: 'Water intake',
                    fields: [num('ml', 'Total ml', water)],
                    save: (v) =>
                      change((x) => {
                        x.water[day] = +v.ml
                      }),
                  })
                }
              >
                {water} ml
              </button>
              <Add
                label="Add 250 ml"
                onClick={() =>
                  change((x) => {
                    x.water[day] = water + 250
                  })
                }
              />
            </div>
            <small className="text-center mt-2">250 ml per glass</small>
          </Card>
        </div>
        <Card title="Weekly food history" icon={CalendarDays}>
          {last(day, 7)
            .reverse()
            .map((s) => (
              <Row
                key={s}
                title={fmt(s)}
                sub={
                  d.foods
                    .filter((a) => a.date === s && matches(q, a.name, a.meal))
                    .map((a) => a.name)
                    .join(', ') || '—'
                }
                end={(d.water[s] || 0) + ' ml'}
                onClick={() => set(s)}
              />
            ))}
        </Card>
      </div>
    </>
  )
}
export function suppForm({ form, change, today }: Api, a?: Supplement) {
  form({
    title: a ? 'Edit supplement' : 'New supplement',
    more: a ? undefined : ['low', 'date'],
    moreLabel: 'Refill alert & start date',
    info: 'Record only your existing or clinician-directed routine. One taken entry uses one dose from stock.',
    fields: [
      field('name', 'Supplement name', a?.name),
      field('dose', 'Existing dosage and instructions', a?.dose),
      { ...select('times', 'Schedule', times, (a?.times ?? ['Morning']).join(',')), type: 'multi' },
      num('stock', 'Starting quantity (doses)', a?.stock ?? 0),
      num('low', 'Remind me at (doses)', a?.low ?? 0),
      dayField(a?.start ?? today),
    ],
    save: (v) =>
      change((x) =>
        put(x.supps, {
          id: a?.id ?? uid(),
          name: v.name,
          dose: v.dose,
          times: v.times.split(','),
          stock: +v.stock,
          low: +v.low,
          start: v.date,
        }),
      ),
    remove: a
      ? () =>
          change((x) => {
            drop(x.supps, a.id)
            for (const k of Object.keys(x.doses)) if (k.split('/')[1] === a.id) delete x.doses[k]
            for (const t of x.tx) if (t.supp === a.id) delete t.supp
          })
      : undefined,
    warning: 'Remove the routine and its dose history? Expenses stay in Money.',
  })
}
export function Doses({ day, compact = false }: { day: string; compact?: boolean }) {
  const app = useApp(),
    { d, change } = app
  const items = times.flatMap((time) =>
    d.supps
      .filter((a) => a.start <= day && a.times.includes(time))
      .map((a) => ({ time, a, key: day + '/' + a.id + '/' + time })),
  )
  const { t } = app
  const rows = (
    <>
      {!items.length && (
        <Empty>
          <button className="textlink" onClick={() => suppForm(app)}>
            Add an existing routine
          </button>
        </Empty>
      )}
      {items.map(({ time, a, key }) => {
        const state = d.doses[key] || ''
        function log(value: string) {
          change((x) => {
            if (value) x.doses[key] = value
            else delete x.doses[key]
          })
        }
        const taken = state === 'Taken'
        return compact ? (
          <button
            key={key}
            className="dailyRow dose"
            aria-label={'Taken ' + a.name + ' ' + time}
            aria-pressed={taken}
            onClick={() => log(taken ? '' : 'Taken')}
          >
            <span className="glyph">
              <Pill size={19} />
            </span>
            <span>
              <strong>{a.name}</strong>
              <small>
                {t(time)} · {a.dose}
                {state ? ' · ' + t(state) : ''}
              </small>
            </span>
            <span className={'check ' + (taken ? 'checked' : '')}>{taken && <Check size={15} />}</span>
          </button>
        ) : (
          <Row
            key={key}
            title={a.name}
            sub={time + ' · ' + a.dose}
            onClick={() => suppForm(app, a)}
            end={
              <select
                value={state}
                aria-label={a.name + ' ' + time}
                onChange={(e) => log(e.target.value)}
              >
                <option value="">Pending</option>
                {['Taken', 'Skipped', 'Missed'].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            }
          />
        )
      })}
    </>
  )
  if (compact)
    return (
      <div className="doseList">
        <h2>{t('Supplements')}</h2>
        {rows}
      </div>
    )
  return (
    <Card
      title="Supplements"
      icon={Pill}
      action={<Add label="New supplement" onClick={() => suppForm(app)} />}
    >
      {rows}
    </Card>
  )
}
function Supplements() {
  const app = useApp(),
    { d, today } = app,
    [day, set] = useState(today)
  return (
    <>
      <Period value={day} set={set} />
      <div className="two">
        <Doses day={day} />
        <div className="stack">
          <Card title="Stock & refills" icon={Pill}>
            {d.supps.map((a) => {
              const left = stock(d, a.id)
              return (
                <Row
                  key={a.id}
                  title={a.name}
                  sub={left + ' doses left' + (left <= a.low ? ' · Refill reminder' : '')}
                  onClick={() => suppForm(app, a)}
                  end={
                    <button
                      className="btn"
                      onClick={() =>
                        transaction(app, undefined, {
                          supp: a.id,
                          category: 'Supplements',
                          name: a.name,
                        })
                      }
                    >
                      Purchase
                    </button>
                  }
                />
              )
            })}
          </Card>
          <Card title="Purchase history" icon={History}>
            <TxList list={d.tx.filter((a) => a.supp)} />
          </Card>
        </div>
      </div>
    </>
  )
}
export default function Food() {
  const { tab } = useApp()
  return (
    <>
      <Tabs items={['Mess', 'Diet', 'Supplements']} />
      {tab === 0 ? <Mess /> : tab === 1 ? <Diet /> : <Supplements />}
    </>
  )
}
