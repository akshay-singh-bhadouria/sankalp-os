import React, { createContext, useContext, useState, type ReactNode as Node } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Trash2,
  X,
  type LucideIcon,
} from 'lucide-react'
import { type Data, type Item, fmt, month, shift, iso } from './model'
import type { Secret } from './storage'
export type Values = Record<string, string>
export type Field = {
  id: string
  label: string
  value?: string | number
  type?: string
  options?: (Item | string)[]
  optional?: boolean
  step?: number
  min?: number
  max?: number | string
  hints?: string[]
  show?: (v: Values) => boolean
}
export type Form = {
  title: string
  info?: Node
  fields: Field[]
  more?: string[]
  moreLabel?: string
  quick?: { label: string; detail: string; run: () => void }[]
  focus?: string
  submit?: string
  save: (v: Values, file?: File) => void | Promise<void>
  remove?: () => void
  warning?: string
}
export type Api = {
  d: Data
  today: string
  change: (mutate: (x: Data) => void) => void
  form: (config: Form) => void
  go: (page: number, tab?: number) => void
  tab: number
  page: number
  secret?: Secret
  secure: (d: Data, key?: Secret) => Promise<void>
  toast: (msg: string) => void
  t: (s: string) => string
}
export const Context = createContext<Api>(null!)
export const useApp = () => useContext(Context)
export const field = (
  id: string,
  label: string,
  value: string | number = '',
  type = 'text',
  optional = false,
): Field => ({ id, label, value, type, optional })
export const select = (
  id: string,
  label: string,
  options: (string | Item)[],
  value?: string,
): Field => ({
  id,
  label,
  value: value ?? (typeof options[0] === 'string' ? options[0] : options[0]?.id),
  type: 'select',
  options,
})
export const num = (
  id: string,
  label: string,
  value: string | number = '',
  min = 0,
  step = 1,
  max = 999999999,
): Field => ({ id, label, value, type: 'number', min, step, max })
export const amount = (value?: number, label = 'Amount (₹)', id = 'amount', min = 0.01) =>
  num(id, label, value === undefined ? '' : value / 100, min, 0.01)
export const dayField = (value = iso(), future = false): Field => ({
  ...field('date', 'Date', value, 'date'),
  max: future ? undefined : iso(),
})
export function put<T extends { id: string }>(arr: T[], item: T) {
  const i = arr.findIndex((a) => a.id === item.id)
  if (i === -1) arr.push(item)
  else arr[i] = item
}
export function drop(arr: { id: string }[], id: string) {
  const i = arr.findIndex((a) => a.id === id)
  if (i !== -1) arr.splice(i, 1)
}
export function Dialog({ config: c, close }: { config: Form; close: () => void }) {
  const [expanded, expand] = useState(false)
  const [v, set] = useState<Values>(
    Object.fromEntries(c.fields.map((f) => [f.id, String(f.value ?? '')])),
  )
  const [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [del, ask] = useState(false)
  const { t } = useApp()
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (!busy && e.target === e.currentTarget) close()
      }}
    >
      <motion.form
        role="dialog"
        aria-label={c.title}
        className="modal"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && !busy) close()
        }}
        onSubmit={async (e) => {
          e.preventDefault()
          if (busy) return
          const file = (e.currentTarget.querySelector('input[type=file]') as HTMLInputElement)
            ?.files?.[0]
          wait(true)
          fail('')
          try {
            if (del) c.remove?.()
            else {
              const values = { ...v }
              for (const f of c.fields)
                if (f.type !== 'file' && (!f.show || f.show(v))) {
                  if (f.type !== 'password') values[f.id] = v[f.id].trim()
                  if (!f.optional && !values[f.id]) throw Error('Please fill in ' + f.label)
                }
              await c.save(values, file)
            }
            close()
          } catch (err) {
            fail((err as Error).message)
            wait(false)
          }
        }}
      >
        <div className="between">
          <h2>{del ? 'Delete this record?' : t(c.title)}</h2>
          <Icon icon={X} label="Close" onClick={close} />
        </div>
        {del ? (
          <p>{c.warning || 'This will permanently remove the record.'}</p>
        ) : (
          <>
            {c.info && <div className="info">{c.info}</div>}
            {!expanded && c.quick?.length ? (
              <div className="repeats">
                <small>{t('Repeat recent')}</small>
                {c.quick.map(({ label, detail, run }, i) => (
                  <button
                    type="button"
                    key={i}
                    disabled={busy}
                    onClick={() => {
                      run()
                      close()
                    }}
                  >
                    <Plus size={16} />
                    <strong>{label}</strong>
                    <small>{detail}</small>
                  </button>
                ))}
              </div>
            ) : null}
            {c.fields.map((f) => {
              if (!expanded && c.more?.includes(f.id)) return null
              if (f.show && !f.show(v)) return null
              const props = {
                name: f.id,
                value: v[f.id],
                required: !f.optional,
                onChange: (
                  e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
                ) => set({ ...v, [f.id]: e.target.value }),
              }
              const selected = v[f.id].split(',').filter(Boolean)
              return (
                <div className="field" key={f.id}>
                  <label htmlFor={'field-' + f.id}>{t(f.label)}</label>
                  {f.type === 'multi' ? (
                    <div className="flex flex-wrap gap-1">
                      {f.options?.map((o) => {
                        const id = typeof o === 'string' ? o : o.id
                        return (
                          <button
                            type="button"
                            className={selected.includes(id) ? 'btn primary' : 'btn'}
                            key={id}
                            onClick={() =>
                              set({
                                ...v,
                                [f.id]: (selected.includes(id)
                                  ? selected.filter((x) => x !== id)
                                  : [...selected, id]
                                ).join(','),
                              })
                            }
                          >
                            {typeof o === 'string' ? t(o) : o.name}
                          </button>
                        )
                      })}
                    </div>
                  ) : f.options ? (
                    <select id={'field-' + f.id} {...props}>
                      {f.options.map((o) =>
                        typeof o === 'string' ? (
                          <option value={o} key={o}>
                            {t(o)}
                          </option>
                        ) : (
                          <option value={o.id} key={o.id}>
                            {o.name}
                          </option>
                        ),
                      )}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea id={'field-' + f.id} {...props} />
                  ) : f.type === 'file' ? (
                    <input type="file" required id={'field-' + f.id} />
                  ) : (
                    <>
                      <input
                        {...props}
                        id={'field-' + f.id}
                        autoFocus={
                          f.id === c.focus &&
                          (!c.quick?.length || !window.matchMedia('(pointer: coarse)').matches)
                        }
                        inputMode={f.type === 'number' ? 'decimal' : undefined}
                        type={f.type}
                        min={f.type === 'date' ? '1900-01-01' : f.min}
                        max={f.max ?? (f.type === 'date' ? '2200-12-31' : undefined)}
                        step={f.step}
                        maxLength={f.type === 'password' ? 512 : 120}
                        list={f.hints ? 'choices' : undefined}
                        autoComplete={f.type === 'password' ? 'new-password' : 'off'}
                      />
                      {f.hints && (
                        <datalist id="choices">
                          {f.hints.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </datalist>
                      )}
                    </>
                  )}
                </div>
              )
            })}
            {c.more?.length && !expanded && (
              <button type="button" className="textlink detailsBtn" onClick={() => expand(true)}>
                {t(c.moreLabel || 'More details')} <ChevronRight size={15} />
              </button>
            )}
          </>
        )}
        {error && (
          <p className="danger" role="alert">
            {error}
          </p>
        )}
        <div className="flex gap-2 mt-2">
          {c.remove && !del && (
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                ask(true)
                fail('')
              }}
            >
              <Trash2 size={16} />
              Delete
            </button>
          )}
          <button type="button" className="btn ml-auto" onClick={close}>
            {t('Cancel')}
          </button>
          <button disabled={busy} className={'btn ' + (del ? 'destructive' : 'primary')}>
            {busy ? '…' : del ? 'Confirm delete' : t(c.submit || 'Save')}
          </button>
        </div>
      </motion.form>
    </div>
  )
}
export function Icon({
  icon: I,
  label,
  onClick,
  className = '',
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      className={'icon ' + className}
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      <I size={18} />
    </button>
  )
}
export function Add({ label, onClick }: { label: string; onClick: () => void }) {
  return <Icon icon={Plus} label={label} onClick={onClick} className="add" />
}
export function Link({ page, tab = 0 }: { page: number; tab?: number }) {
  const { go } = useApp()
  return <Icon label="View details" onClick={() => go(page, tab)} icon={ArrowUpRight} />
}
export function Card({
  title,
  icon: I,
  action,
  children,
  className = '',
}: {
  title: string
  icon?: LucideIcon
  action?: Node
  children: Node
  className?: string
}) {
  const { t } = useApp()
  return (
    <section className={'card ' + className}>
      <div className="between heading">
        <h2>
          {I && <I size={20} />}
          {t(title)}
        </h2>
        <div className="flex items-center gap-2">{action}</div>
      </div>
      {children}
    </section>
  )
}
export function Row({
  title,
  sub,
  end,
  onClick,
}: {
  title: Node
  sub?: Node
  end?: Node
  onClick?: () => void
}) {
  return (
    <div className="row">
      <button className="grow text-left min-w-0" disabled={!onClick} onClick={onClick}>
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </button>
      {end}
    </div>
  )
}
export function CheckBtn({
  checked,
  toggle,
  label,
}: {
  checked: boolean
  toggle: () => void
  label: string
}) {
  return (
    <button
      aria-pressed={checked}
      aria-label={label}
      onClick={toggle}
      className={'check ' + (checked ? 'checked' : '')}
    >
      {checked && <Check size={15} strokeWidth={3} />}
    </button>
  )
}
export function Tabs({ items }: { items: string[] }) {
  const { page, go, tab, t } = useApp()
  return (
    <div className="tabs">
      {items.map((x, i) => (
        <button className={i === tab ? 'selected' : ''} key={x} onClick={() => go(page, i)}>
          {t(x)}
        </button>
      ))}
    </div>
  )
}
export const Empty = ({ children }: { children: Node }) => <p className="empty">{children}</p>
export const Meter = ({ v, max }: { v: number; max: number }) => (
  <div className="meter">
    <div style={{ width: Math.min(100, max ? (100 * v) / max : 0) + '%' }} />
  </div>
)
export function Period({
  value,
  set,
  monthly = false,
  future = false,
}: {
  value: string
  set: (v: string) => void
  monthly?: boolean
  future?: boolean
}) {
  const nav = monthly ? month : shift
  return (
    <div className="period">
      <Icon icon={ChevronLeft} label="Previous" onClick={() => set(nav(value, -1))} />
      <label>
        {fmt(
          value,
          monthly
            ? { month: 'long', year: 'numeric' }
            : { day: 'numeric', month: 'short', year: 'numeric' },
        )}
        <input
          aria-label="Choose date"
          type={monthly ? 'month' : 'date'}
          value={monthly ? value.slice(0, 7) : value}
          max={future ? undefined : iso().slice(0, monthly ? 7 : 10)}
          onChange={(e) => {
            if (e.target.value && e.target.validity.valid) set(e.target.value + (monthly ? '-01' : ''))
          }}
        />
      </label>
      <button
        className="icon"
        aria-label="Next"
        disabled={!future && nav(value, 1) > iso()}
        onClick={() => set(nav(value, 1))}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  )
}
export function Filter({ q, set }: { q: string; set: (s: string) => void }) {
  return (
    <label className="search">
      <Search size={16} />
      <input
        placeholder="Search"
        aria-label="Search"
        type="search"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
export const matches = (q: string, ...strings: string[]) =>
  strings.join(' ').toLowerCase().includes(q.trim().toLowerCase())
