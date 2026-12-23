import { useState } from 'react'
import {
  Sunrise,
  Flower2,
  Dumbbell,
  BookOpen,
  GraduationCap,
  Heart,
  Footprints,
  Droplets,
  Flame,
  CalendarDays,
  Target,
  NotebookPen,
  Check,
  Pencil,
} from 'lucide-react'
import { eligible, streak, type Habit, type Data, last, date, fmt, span, uid } from './model'
import {
  useApp,
  put,
  drop,
  Card,
  Row,
  Add,
  Icon,
  Empty,
  Filter,
  matches,
  Tabs,
  Period,
  CheckBtn,
  field,
  num,
  select,
  dayField,
  type Api,
} from './ui'
const glyphs = [Sunrise, Flower2, Dumbbell, BookOpen, GraduationCap, Heart, Footprints, Droplets]
const colors = ['#f49a26', '#9362e5', '#2da579', '#4a8ae9', '#ed708c', '#e25451', '#24a3bc', '#4873ca']
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export function habitForm({ d, today, form, change }: Api, h?: Habit) {
  form({
    title: h ? 'Edit habit' : 'New habit',
    focus: 'name',
    more: h ? undefined : ['icon', 'color', 'date'],
    moreLabel: 'Icon, colour & start date',
    fields: [
      field('name', 'Habit or routine', h?.name),
      select(
        'icon',
        'Icon',
        ['Sunrise', 'Meditation', 'Exercise', 'Book', 'Study', 'Heart', 'Walk', 'Water'].map(
          (name, i) => ({ id: String(i), name }),
        ),
        String(h?.icon ?? 0),
      ),
      select(
        'color',
        'Colour',
        ['Orange', 'Violet', 'Green', 'Blue', 'Pink', 'Red', 'Teal', 'Indigo'].map((name, i) => ({
          id: String(i),
          name,
        })),
        String(h?.color ?? d.habits.length % 8),
      ),
      { ...dayField(h?.start ?? today), label: 'Start date' },
      {
        ...select(
          'week',
          'Repeat on',
          weekdays.map((name, i) => ({ id: String(i), name })),
          (h?.week ?? [0, 1, 2, 3, 4, 5, 6]).join(','),
        ),
        type: 'multi',
      },
    ],
    save: (v) =>
      change((x) =>
        put(x.habits, {
          name: v.name,
          id: h?.id ?? uid(),
          icon: +v.icon,
          color: +v.color,
          start: v.date,
          week: v.week.split(',').map(Number),
          done: h?.done ?? [],
        }),
      ),
    remove: h ? () => change((x) => drop(x.habits, h.id)) : undefined,
    warning: 'Delete this habit and its entire history?',
  })
}
function toggle(x: Data, h: Habit, s: string) {
  const item = x.habits.find((a) => a.id === h.id)!
  item.done = item.done.includes(s) ? item.done.filter((i) => i !== s) : [...item.done, s]
}
export function HabitList({ day, all = false, q = '' }: { day: string; all?: boolean; q?: string }) {
  const app = useApp(),
    { d, change } = app
  const list = d.habits.filter((h) => (all || eligible(h, day)) && matches(q, h.name))
  const week = last(day, 7)
  return (
    <>
      {!list.length ? (
        <Empty>
          No habits here yet.{' '}
          <button className="textlink" onClick={() => habitForm(app)}>
            Add a habit
          </button>
        </Empty>
      ) : (
        <>
          <div className="habitrow labels">
            <span />
            <div className="week">
              {week.map((s) => (
                <span key={s}>{fmt(s, { weekday: 'narrow' })}</span>
              ))}
            </div>
            <span />
          </div>
          {list.map((h) => {
            const I = glyphs[h.icon],
              n = streak(h, day).n
            return (
              <div
                className="habitrow"
                key={h.id}
                style={{ '--color': colors[h.color] } as React.CSSProperties}
              >
                <button className="habitname" onClick={() => habitForm(app, h)}>
                  <span className="glyph">
                    <I size={20} />
                  </span>
                  <strong>{h.name}</strong>
                  <span className="streak">
                    <Flame size={14} />
                    {n}
                  </span>
                </button>
                <div className="week">
                  {week.map((s) => (
                    <button
                      key={s}
                      title={fmt(s)}
                      aria-label={h.name + ' ' + s}
                      aria-pressed={h.done.includes(s)}
                      disabled={!eligible(h, s)}
                      onClick={() => change((x) => toggle(x, h, s))}
                      className={h.done.includes(s) ? 'hit' : ''}
                    />
                  ))}
                </div>
                {eligible(h, day) ? (
                  <CheckBtn
                    checked={h.done.includes(day)}
                    label={'Complete ' + h.name}
                    toggle={() => change((x) => toggle(x, h, day))}
                  />
                ) : (
                  <span>–</span>
                )}
              </div>
            )
          })}
        </>
      )}
    </>
  )
}
export function hoursForm({ form, change, d, today }: Api, day = today) {
  const hours = d.hours[day]
  form({
    title: 'Study & sleep',
    fields: [
      dayField(day),
      num('study', 'Study hours', hours?.study ?? 0, 0, 0.01, 24),
      num('sleep', 'Sleep hours', hours?.sleep ?? 0, 0, 0.01, 24),
    ],
    save: (v) => {
      if (+v.study + +v.sleep > 24) throw Error('Total time cannot exceed 24 hours.')
      change((x) => {
        x.hours[v.date] = { study: +v.study, sleep: +v.sleep }
      })
    },
  })
}
export function DailyHabits() {
  const app = useApp(),
    { d, today, change, t } = app
  const habits = d.habits.filter((h) => eligible(h, today))
  const done = habits.filter((h) => h.done.includes(today)).length
  return (
    <section className="card dailyHabits">
      <div className="between">
        <h2>{t('Habits')}</h2>
        {habits.length > 0 && (
          <span className="habitCount">
            <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="var(--line)" strokeWidth="3" fill="none" />
              <circle
                cx="12"
                cy="12"
                r="9"
                transform="rotate(-90 12 12)"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
                pathLength="100"
                strokeDasharray={(100 * done) / habits.length + ' 100'}
              />
            </svg>
            {done}/{habits.length} {t('done')}
          </span>
        )}
      </div>
      {!habits.length && (
        <button className="textlink empty" onClick={() => habitForm(app)}>
          {t('Add habit')}
        </button>
      )}
      {habits.map((h) => {
        const I = glyphs[h.icon],
          checked = h.done.includes(today)
        return (
          <button
            key={h.id}
            className="dailyRow"
            aria-label={'Complete ' + h.name}
            aria-pressed={checked}
            style={{ '--color': colors[h.color] } as React.CSSProperties}
            onClick={() => change((x) => toggle(x, h, today))}
          >
            <span className="glyph">
              <I size={20} />
            </span>
            <strong>{h.name}</strong>
            <span className={'check ' + (checked ? 'checked' : '')}>
              {checked && <Check size={15} />}
            </span>
          </button>
        )
      })}
    </section>
  )
}
function Heatmap() {
  const { d, today, change } = useApp()
  const [id, set] = useState(''),
    [day, pick] = useState(today)
  const h = d.habits.find((a) => a.id === id)
  const range = last(today, 365)
  const column = (i: number) => 2 + Math.floor((date(range[0]).getDay() + i) / 7)
  const color = h ? colors[h.color] : '#149d6a'
  const tint = (p: number) => 'color-mix(in srgb, ' + color + ' ' + p + '%, var(--soft))'
  const cells = range.map((s) => {
    const habits = (h ? [h] : d.habits).filter((a) => eligible(a, s))
    const count = habits.filter((a) => a.done.includes(s)).length
    return { s, n: habits.length, count }
  })
  const count = cells.reduce((n, c) => n + c.count, 0),
    n = cells.reduce((n, c) => n + c.n, 0)
  return (
    <Card
      title="Habit activity"
      icon={CalendarDays}
      action={
        <select aria-label="Filter habit" value={id} onChange={(e) => set(e.target.value)}>
          <option value="">All habits</option>
          {d.habits.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      }
    >
      <p>
        {count} completions · {n ? Math.round((count / n) * 100) : 0}% over the last 365 days{' '}
        {h && ' · Best streak ' + streak(h, today).best + ' days'}
      </p>
      <div className="overflow-x-auto">
        <div className="heat">
          {range.map(
            (s, i) =>
              s.endsWith('-01') &&
              i < 355 && (
                <small key={'label' + s} style={{ gridRow: 1, gridColumn: column(i) }}>
                  {fmt(s, { month: 'short' })}
                </small>
              ),
          )}
          {[1, 3, 5].map((i) => (
            <small key={i} style={{ gridRow: 2 + i, gridColumn: 1 }}>
              {weekdays[i]}
            </small>
          ))}
          {cells.map(({ s, count, n }, i) => (
            <button
              key={s}
              title={fmt(s) + ' · ' + count + '/' + n}
              aria-label={s}
              style={{
                gridRow: 2 + date(s).getDay(),
                gridColumn: column(i),
                background: count ? tint(20 + (80 * count) / n) : undefined,
                outline: s === day ? '2px solid var(--ink)' : undefined,
              }}
              onClick={() => pick(s)}
            />
          ))}
        </div>
      </div>
      <div className="between">
        <small>{fmt(range[0])}</small>
        <small className="legend">
          Less{' '}
          {[0, 25, 50, 75, 100].map((n) => (
            <i key={n} style={{ background: n ? tint(n) : 'var(--line)' }} />
          ))}{' '}
          More
        </small>
        <small>Today</small>
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-4">
        <strong>{fmt(day)}</strong>
        {d.habits
          .filter((a) => eligible(a, day))
          .map((a) => (
            <button
              key={a.id}
              className={'btn ' + (a.done.includes(day) ? 'primary' : '')}
              onClick={() => change((x) => toggle(x, a, day))}
            >
              {a.name}
            </button>
          ))}
      </div>
    </Card>
  )
}
function Commitment() {
  const { d, form, change, today } = useApp()
  const note = (restart: boolean, item?: Data['notes'][number]) =>
    form({
      title: restart ? 'Begin again' : 'Reflection',
      info: restart
        ? 'A fresh start can build on what you learned. Your earlier reflections will stay here.'
        : undefined,
      fields: [
        field('name', 'What would you like to remember?', item?.name, 'textarea', restart),
        field('trigger', 'Triggers or helpful responses (optional)', item?.trigger, 'text', true),
      ],
      save: (v) =>
        change((x) => {
          if (restart) x.since = today
          put(x.notes, {
            id: item?.id ?? uid(),
            date: item?.date ?? today,
            name: v.name || 'A fresh start',
            trigger: v.trigger,
            restart: item?.restart ?? restart,
          })
        }),
      remove: item ? () => change((x) => drop(x.notes, item.id)) : undefined,
    })
  const n = span(d.since, today)
  return (
    <div className="two">
      <Card title="Brahmacharya" icon={Flower2}>
        <p>
          A personal spiritual practice. Choose a commitment that reflects your values, and return to it
          with kindness.
        </p>
        {d.commitment && (
          <>
            <h3>{d.commitment}</h3>
            <p>
              {n} days since {fmt(d.since)} ·{' '}
              {n >= d.goal ? 'Milestone reached' : d.goal - n + ' days to your milestone'}
            </p>
            <div className="actions">
              <button onClick={() => note(true)} className="btn">
                Begin again
              </button>
            </div>
          </>
        )}
        <button
          className="btn primary mt-4"
          onClick={() =>
            form({
              title: 'Personal commitment',
              fields: [
                field('name', 'My intention', d.commitment, 'textarea'),
                { ...dayField(d.since), label: 'Starting date' },
                num('goal', 'Milestone in days', d.goal, 1),
              ],
              save: (v) =>
                change((x) => {
                  x.commitment = v.name
                  x.since = v.date
                  x.goal = +v.goal
                }),
            })
          }
        >
          {d.commitment ? 'Edit' : 'Set commitment'}
        </button>
      </Card>
      <Card
        title="Reflections"
        icon={NotebookPen}
        action={<Add label="New reflection" onClick={() => note(false)} />}
      >
        {!d.notes.length && <Empty>Record triggers, support and small moments of progress.</Empty>}
        {[...d.notes].reverse().map((a) => (
          <Row
            key={a.id}
            title={a.name}
            sub={[a.date, a.trigger].filter(Boolean).join(' · ')}
            onClick={() => note(false, a)}
          />
        ))}
      </Card>
    </div>
  )
}
export default function Habits() {
  const app = useApp(),
    { tab, d, today } = app,
    [day, set] = useState(today),
    [q, search] = useState('')
  const week = last(day, 7)
  return (
    <>
      <Tabs items={['Habits', 'Study & sleep', 'Brahmacharya']} />
      {tab === 0 ? (
        <>
          <Card
            title="My habits"
            icon={Target}
            action={<Add label="Add habit" onClick={() => habitForm(app)} />}
          >
            <div className="between wrap">
              <Filter q={q} set={search} />
              <Period value={day} set={set} />
            </div>
            <HabitList day={day} q={q} all />
          </Card>
          <Heatmap />
        </>
      ) : tab === 1 ? (
        <Card title="Weekly hours" action={<Period value={day} set={set} />}>
          {week.map((s) => (
            <Row
              key={s}
              title={fmt(s, { weekday: 'long', day: 'numeric', month: 'short' })}
              sub={(d.hours[s]?.study || 0) + ' h study · ' + (d.hours[s]?.sleep || 0) + ' h sleep'}
              onClick={() => hoursForm(app, s)}
              end={<Icon icon={Pencil} label="Log hours" onClick={() => hoursForm(app, s)} />}
            />
          ))}
          <h3>
            {week.reduce((n, s) => n + (d.hours[s]?.study || 0), 0).toFixed(2)} study hours this week
          </h3>
        </Card>
      ) : (
        <Commitment />
      )}
    </>
  )
}
