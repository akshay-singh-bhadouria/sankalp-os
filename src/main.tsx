import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutGrid,
  CircleCheckBig,
  Wallet,
  Utensils,
  Settings as Cog,
  Bell,
  LockKeyhole,
} from 'lucide-react'
import { motion, MotionConfig } from 'framer-motion'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/plus-jakarta-sans/index.css'
import './style.css'
import Today, { alerts, taskForm } from './Today'
import Habits from './Habits'
import Money from './Money'
import Food from './Food'
import { Settings } from './Settings'
import { type Data, iso, initial, sections } from './model'
import { type Form, type Api, Context, Dialog, Icon } from './ui'
import { read, save, open, type Secret } from './storage'
const appBase = import.meta.env.BASE_URL
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(appBase + 'sw.js').catch(() => {
    document.documentElement.dataset.offline = 'failed'
    window.dispatchEvent(new Event('offlineFailed'))
  })
}
const pages = [Today, Habits, Money, Food, Settings],
  icons = [LayoutGrid, CircleCheckBig, Wallet, Utensils]
const hi: Record<string, string> = {
  Today: 'आज',

  Money: 'पैसे',

  Settings: 'सेटिंग्स',
  Habits: 'आदतें',
  Food: 'खानपान',
  'Log food': 'भोजन लिखें',
  Tiffin: 'टिफिन',
  'Daily log': 'आज का रिकॉर्ड',
  Morning: 'सुबह',
  Night: 'रात',
  Afternoon: 'दोपहर',
  Evening: 'शाम',
  Taken: 'लिया',
  Logged: 'दर्ज',
  'Mark present': 'दर्ज करें',
  'More details': 'अधिक जानकारी',
  'Repeat recent': 'फिर से जोड़ें',
  Expenses: 'खर्च',
  Study: 'पढ़ाई',
  Sleep: 'नींद',
  'Add expense': 'खर्च जोड़ें',
  'Log meal': 'भोजन दर्ज करें',
  Supplements: 'सप्लीमेंट्स',
  'Study time': 'पढ़ाई का समय',
  'Today’s habits': 'आज की आदतें',
  'Add habit': 'आदत जोड़ें',
  done: 'पूरी',
  Spending: 'खर्च',
  'This month': 'इस महीने',
  'Mess attendance': 'मेस उपस्थिति',
  'Daily tasks': 'दैनिक कार्य',
  Reminders: 'अनुस्मारक',
  Tasks: 'कार्य',
  'Study & sleep': 'पढ़ाई और नींद',
  Customize: 'बदलें',
  'Customize Today': 'आज का पेज बदलें',
  Save: 'सहेजें',
  Cancel: 'रद्द करें',
  Mess: 'मेस',
  Diet: 'आहार',
  Overview: 'सारांश',
  Transactions: 'लेन-देन',
  Udhaar: 'उधार',
  'Budgets & goals': 'बजट और लक्ष्य',
  Brahmacharya: 'ब्रह्मचर्य',
  Profile: 'प्रोफ़ाइल',
  Appearance: 'दिखावट',
  'Offline access': 'ऑफ़लाइन पहुँच',
  'Backup & restore': 'बैकअप और पुनर्स्थापना',
  'App lock': 'ऐप लॉक',
  Light: 'हल्का',
  Dark: 'गहरा',
  'My habits': 'मेरी आदतें',
  'Habit activity': 'आदतों की गतिविधि',
  'Saved locally': 'डिवाइस पर सुरक्षित',
}
function Brand() {
  return (
    <div className="brand">
      <img src={appBase + 'mark.svg'} alt="" />
      <span>
        Sankalp <em>OS</em>
      </span>
    </div>
  )
}
function App() {
  const [d, setData] = useState<Data>(),
    [locked, lock] = useState(false),
    [busy, setBusy] = useState(false),
    [error, fail] = useState('')
  const [secret, setSecret] = useState<Secret>(),
    [message, notify] = useState(''),
    [modal, show] = useState<Form>()
  const [[page, tab], nav] = useState([0, 0]),
    [today, setToday] = useState(iso()),
    [saving, pending] = useState(false)
  const writes = useRef(Promise.resolve()),
    current = useRef<Data | undefined>(undefined),
    timer = useRef(0)
  function display(data: Data, key?: Secret) {
    current.current = data
    setData(data)
    setSecret(key)
    lock(false)
  }
  useEffect(() => {
    read()
      .then((body) => {
        if (body && 'format' in body) lock(true)
        else display(body || initial(true))
      })
      .catch((e) => fail(e.message))
    const interval = setInterval(() => setToday(iso()), 15000)
    return () => clearInterval(interval)
  }, [])
  function toast(s: string) {
    notify(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => notify(''), 3200)
  }
  async function secure(data: Data, key?: Secret) {
    await writes.current
    await save(data, key)
    display(data, key)
  }
  function change(fn: (copy: Data) => void) {
    const copy = structuredClone(current.current!)
    fn(copy)
    display(copy, secret)
    pending(true)
    // Preserve the user's edit order, even when encryption is asynchronous.
    const job = writes.current
      .then(() => save(copy, secret))
      .catch((e) => {
        fail('Could not save. ' + e.message)
      })
    writes.current = job
    job.then(() => {
      if (writes.current === job) pending(false)
    })
  }
  function go(p: number, t = 0) {
    nav([p, t])
    show(undefined)
    window.scrollTo(0, 0)
  }
  if (!d || locked)
    return (
      <div className="center" data-theme="AMOLED">
        <form
          className="card stack unlock"
          onSubmit={async (e) => {
            e.preventDefault()
            setBusy(true)
            fail('')
            const pass = String(new FormData(e.currentTarget).get('pass'))
            try {
              const row = await read()
              if (row && 'format' in row) {
                const { data, secret } = await open(row, pass)
                display(data, secret)
              } else location.reload()
            } catch (e) {
              fail((e as Error).message)
            } finally {
              setBusy(false)
            }
          }}
        >
          <Brand />
          {locked && (
            <>
              <h2>Unlock Sankalp OS</h2>
              <input
                autoFocus
                type="password"
                name="pass"
                placeholder="Passphrase"
                aria-label="Passphrase"
                required
              />
              <button className="btn primary" disabled={busy}>
                Unlock
              </button>
            </>
          )}
          {error && <p className="danger">{error}</p>}
        </form>
      </div>
    )
  const t = (s: string) => (d.hindi ? hi[s] || s : s)
  const api: Api = { d, today, change, form: show, go, tab, page, secret, secure, toast, t }
  const reminders = alerts(d, today)
  const Page = pages[page]
  return (
    <Context.Provider value={api}>
      <div data-theme={d.theme} className="app">
        <header>
          <div className="bar">
            <div className="identity">
              <Brand />
              {d.demo && <span className="demoTag">Sample</span>}
            </div>
            <nav aria-label="Main">
              {sections.map((name, i) => {
                const I = icons[i]
                return (
                  <button
                    key={i}
                    className={page === i ? 'active' : ''}
                    aria-current={page === i ? 'page' : undefined}
                    onClick={() => go(i)}
                  >
                    <I size={19} />
                    {t(name)}
                  </button>
                )
              })}
            </nav>
            <div className="tools">
              {saving && <small className="saveState">Saving…</small>}
              {secret && (
                <Icon
                  icon={LockKeyhole}
                  label="Lock app"
                  onClick={async () => {
                    await writes.current
                    location.reload()
                  }}
                />
              )}
              <Icon
                icon={Bell}
                className={'bell ' + (reminders.length ? 'alert' : '')}
                label="Reminders"
                onClick={() =>
                  show({
                    title: 'Reminders',
                    info: reminders.length ? (
                      <div className="stack">
                        {reminders.map((a, i) => (
                          <strong key={i}>{a}</strong>
                        ))}
                      </div>
                    ) : (
                      'You are all caught up.'
                    ),
                    fields: [],
                    submit: 'New reminder',
                    save: () => {
                      window.setTimeout(() => taskForm(api, undefined, true), 0)
                    },
                  })
                }
              />
              <Icon
                icon={Cog}
                label={t('Settings')}
                className={page === 4 ? 'gear active' : 'gear'}
                onClick={() => go(4)}
              />
            </div>
          </div>
        </header>
        <main>
          {error && (
            <div className="warning" role="alert">
              {error}
            </div>
          )}
          <motion.div
            key={page}
            className="content"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            {page !== 0 && <h1>{t(sections[page] || 'Settings')}</h1>}
            <Page />
          </motion.div>
        </main>
        {modal && <Dialog config={modal} close={() => show(undefined)} />}
        {message && (
          <div className="toast" role="status">
            {message}
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
)
