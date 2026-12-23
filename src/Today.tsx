import { useState } from 'react'
import { Plus, Utensils, ChevronRight, Wallet, Clock3, Salad } from 'lucide-react'
import { type Data, fmt, dueRules, stock, widgets, uid, money, sumType } from './model'
import { useApp, type Api, Add, CheckBtn, Empty, Period, field, dayField, select, put, drop } from './ui'
import { DailyHabits, hoursForm } from './Habits'
import { transaction, TxList } from './Money'
import { Meals, Doses, foodForm } from './Food'
export function customize({ d, change, form }: Api) {
  form({
    title: 'Customize Today',
    info: 'Choose what appears on Today. Food and expense shortcuts stay available.',
    fields: [
      {
        ...select(
          'cards',
          'Show on Today',
          widgets,
          widgets.filter((a) => !d.hidden.includes(a)).join(','),
        ),
        type: 'multi',
      },
    ],
    save: (v) =>
      change((x) => {
        x.hidden = widgets.filter((a) => !v.cards.split(',').includes(a))
      }),
  })
}
export function taskForm(
  { today, form, change }: Api,
  item?: Data['tasks'][number],
  reminder = false,
  day = today,
) {
  form({
    title: item ? 'Edit item' : reminder ? 'New reminder' : 'New task',
    more: item || reminder ? undefined : ['kind', 'date', 'time'],
    moreLabel: 'Date, time & reminders',
    focus: 'name',
    fields: [
      field('name', 'Title', item?.name),
      select('kind', 'Type', ['Task', 'Reminder'], (item?.reminder ?? reminder) ? 'Reminder' : 'Task'),
      dayField(item?.date ?? day, true),
      field('time', 'Time (optional)', item?.time, 'time', true),
    ],
    save: (v) =>
      change((x) =>
        put(x.tasks, {
          id: item?.id ?? uid(),
          date: v.date,
          name: v.name,
          done: item?.done ?? false,
          reminder: v.kind === 'Reminder',
          time: v.time,
        }),
      ),
    remove: item ? () => change((x) => drop(x.tasks, item.id)) : undefined,
  })
}
export function alerts(d: Data, today: string) {
  return [
    ...d.tasks
      .filter((a) => !a.done && a.reminder && a.date <= today)
      .map((a) => a.name + ' · ' + fmt(a.date) + ' ' + a.time),
    ...dueRules(d, today).map((a) => 'Payment due · ' + a.name),
    ...d.supps.filter((a) => stock(d, a.id) <= a.low).map((a) => 'Refill · ' + a.name),
  ]
}
function Tasks() {
  const app = useApp(),
    { today, d, change, t } = app,
    [day, set] = useState(today),
    [reminder, choose] = useState(false)
  const tasks = d.tasks
    .filter((a) => a.reminder === reminder && (reminder || a.date === day))
    .sort((a, b) => +a.done - +b.done || a.date.localeCompare(b.date))
  return (
    <section className="tasks">
      <div className="between">
        <h2>{t(reminder ? 'Reminders' : 'Tasks')}</h2>
        <div className="flex items-center gap-2">
          <button className="switchTasks" onClick={() => choose(!reminder)}>
            {t(reminder ? 'Tasks' : 'Reminders')}
          </button>
          <Add
            label={reminder ? 'New reminder' : 'New task'}
            onClick={() => taskForm(app, undefined, reminder, day)}
          />
        </div>
      </div>
      {tasks.map((a) => (
        <div className="task" key={a.id}>
          <CheckBtn
            label={'Complete ' + a.name}
            checked={a.done}
            toggle={() =>
              change((x) => {
                x.tasks.find((b) => b.id === a.id)!.done = !a.done
              })
            }
          />
          <button
            className={'grow text-left ' + (a.done ? 'line-through muted' : '')}
            onClick={() => taskForm(app, a)}
          >
            {a.name}
          </button>
          <small>
            {a.reminder && fmt(a.date)} {a.time}
          </small>
        </div>
      ))}
      {!tasks.length && <Empty>{reminder ? 'No reminders yet.' : 'No tasks for this day.'}</Empty>}
      {!reminder && (
        <details className="taskDates">
          <summary>{day === today ? 'Other days' : fmt(day)}</summary>
          <div className="between">
            <Period value={day} set={set} future />
            <button className="textlink" onClick={() => set(today)}>
              Today
            </button>
          </div>
        </details>
      )}
    </section>
  )
}
function Log() {
  const app = useApp(),
    { d, today, t } = app
  const foods = d.foods.filter((f) => f.date === today)
  const expenses = d.tx.filter((a) => a.date === today && a.type === 'Expense')
  const hours = d.hours[today]
  return (
    <section className="card daylog">
      <h2>{t('Daily log')}</h2>
      {!d.hidden.includes('Spending') && (
        <details>
          <summary>
            <Wallet size={19} />
            {t('Expenses')}
            <span>{money(sumType(expenses, 'Expense'))}</span>
            <ChevronRight size={16} />
          </summary>
          <TxList list={expenses} />
        </details>
      )}
      <details>
        <summary>
          <Salad size={19} />
          {t('Food')}
          <span>
            {foods.length} {foods.length === 1 ? 'entry' : 'entries'}
          </span>
          <ChevronRight size={16} />
        </summary>
        {foods.length ? (
          [...foods].reverse().map((a) => (
            <button key={a.id} className="between entry" onClick={() => foodForm(app, today, a)}>
              <strong>{a.name}</strong>
              <small>
                {a.meal} · {a.portion}
              </small>
            </button>
          ))
        ) : (
          <Empty>No food logged yet.</Empty>
        )}
      </details>
      {!d.hidden.includes('Study & sleep') && (
        <button className="hours" onClick={() => hoursForm(app)}>
          <Clock3 size={19} />
          {t('Study & sleep')}
          <span>{hours ? hours.study + ' h / ' + hours.sleep + ' h' : 'Log hours'}</span>
          <ChevronRight size={16} />
        </button>
      )}
    </section>
  )
}
export default function Today() {
  const app = useApp(),
    { d, today, t } = app
  const visible = (id: string) => !d.hidden.includes(id)
  const date = new Date(today + 'T12:00:00').toLocaleDateString(d.hindi ? 'hi-IN' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  return (
    <>
      <div className="dayHead">
        <div className="dayTitle">
          <h1>{t('Today')}</h1>
          <p>{date}</p>
        </div>
        <div className="shortcuts">
          <button className="btn secondary" onClick={() => foodForm(app, today)}>
            <Utensils size={18} />
            {t('Log food')}
          </button>
          <button className="btn primary" onClick={() => transaction(app, undefined, {}, true)}>
            <Plus size={19} />
            {t('Add expense')}
          </button>
        </div>
      </div>
      <div className="dailyGrid">
        {visible('Habits') && <DailyHabits />}
        {(visible('Meals') || visible('Supplements')) && (
          <section className="card routine">
            {visible('Meals') && <Meals day={today} compact />}
            {visible('Supplements') && <Doses day={today} compact />}
          </section>
        )}
        {visible('Tasks') && (
          <div className="card taskBox">
            <Tasks key={today} />
          </div>
        )}
        <Log />
      </div>
    </>
  )
}
