import {
  Download,
  Upload,
  Palette,
  Database,
  UserRound,
  LockKeyhole,
  Smartphone,
  SlidersHorizontal,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { initial } from './model'
import { derive, download, open, read } from './storage'
import { useApp, Card, Row, field, type Values } from './ui'
import { customize } from './Today'
let promptEvent: any
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  promptEvent = e
  window.dispatchEvent(new Event('installReady'))
})
export function Settings() {
  const app = useApp(),
    { d, t, change, secret, secure, form, toast } = app
  const [failed, offlineError] = useState(document.documentElement.dataset.offline === 'failed')
  const [install, set] = useState(!!promptEvent),
    [ready, status] = useState(false)
  useEffect(() => {
    const onError = () => offlineError(true)
    window.addEventListener('offlineFailed', onError)
    const handler = () => set(true)
    window.addEventListener('installReady', handler)
    navigator.serviceWorker?.ready.then(() => status(true))
    return () => {
      window.removeEventListener('installReady', handler)
      window.removeEventListener('offlineFailed', onError)
    }
  }, [])
  const password = field('pass', 'Passphrase', '', 'password'),
    repeat = field('confirm', 'Confirm passphrase', '', 'password')
  const validate = (v: Values) => {
    if (v.pass.length < 8 || v.pass !== v.confirm)
      throw Error('Use at least 8 characters and enter the same passphrase twice.')
  }
  const info = 'Use at least 8 characters. Keep a copy somewhere safe. There is no passphrase recovery.'
  function protect(remove = false) {
    form({
      title: remove ? 'Turn off encryption' : secret ? 'Change passphrase' : 'Enable encryption',
      info: remove ? 'The local database will be saved without encryption.' : info,
      fields: [
        ...(secret ? [field('current', 'Current passphrase', '', 'password')] : []),
        ...(remove ? [] : [password, repeat]),
      ],
      save: async (v) => {
        if (secret) {
          const row = await read(false)
          if (!row || !('format' in row)) throw Error('Reload and try again.')
          await open(row, v.current)
        }
        if (!remove) validate(v)
        await secure(d, remove ? undefined : await derive(v.pass))
        toast(remove ? 'Encryption disabled' : 'Encryption enabled')
      },
    })
  }
  function backup() {
    form({
      title: 'Encrypted backup',
      info: 'Choose a passphrase for this backup. ' + info,
      fields: [password, repeat],
      submit: 'Download',
      save: async (v) => {
        validate(v)
        await download(d, v.pass)
      },
    })
  }
  function restore() {
    form({
      title: 'Restore backup',
      info: 'This replaces all current records. Your current app lock setting is kept. Type RESTORE to continue.',
      fields: [field('file', 'Backup file', '', 'file'), password, field('confirm', 'Type RESTORE')],
      submit: 'Restore',
      save: async (v, file) => {
        if (v.confirm !== 'RESTORE' || !file) throw Error('Select a file and type RESTORE.')
        const result = await open(JSON.parse(await file.text()), v.pass)
        await secure(result.data, secret)
        toast('Backup restored')
      },
    })
  }
  return (
    <div className="two">
      <div className="stack">
        <Card title="Profile" icon={UserRound}>
          <Row
            title={d.name}
            sub={d.demo ? 'Sample profile · all changes are saved here' : 'Local profile'}
            end={
              <button
                className="btn"
                onClick={() =>
                  form({
                    title: 'Edit profile',
                    fields: [field('name', 'Display name', d.name)],
                    save: (v) =>
                      change((x) => {
                        x.name = v.name
                      }),
                  })
                }
              >
                Edit
              </button>
            }
          />
          {d.demo && (
            <button
              className="btn primary"
              onClick={() =>
                form({
                  title: 'Start fresh',
                  info: 'This removes the sample records and everything you added to this profile. Download a backup first to keep a copy.',
                  fields: [field('name', 'Your name'), field('confirm', 'Type START to confirm')],
                  save: async (v) => {
                    if (v.confirm !== 'START') throw Error('Type START to continue.')
                    await secure({ ...initial(false, v.name), theme: d.theme, hindi: d.hindi }, secret)
                    app.go(0)
                  },
                })
              }
            >
              Start fresh with my data
            </button>
          )}
        </Card>
        <Card title="Appearance" icon={Palette}>
          <div className="actions">
            {['Light', 'Dark', 'AMOLED'].map((theme) => (
              <button
                className={'btn ' + (theme === d.theme ? 'primary' : '')}
                key={theme}
                onClick={() =>
                  change((x) => {
                    x.theme = theme
                  })
                }
              >
                {t(theme)}
              </button>
            ))}
          </div>
          <Row
            title="Language / भाषा"
            sub="Hindi for dashboard and navigation"
            end={
              <select
                aria-label="Language"
                value={+d.hindi}
                onChange={(e) =>
                  change((x) => {
                    x.hindi = e.target.value === '1'
                  })
                }
              >
                <option value="0">English</option>
                <option value="1">हिन्दी</option>
              </select>
            }
          />
          <button className="btn" onClick={() => customize(app)}>
            <SlidersHorizontal size={16} />
            {t('Customize Today')}
          </button>
        </Card>
      </div>
      <div className="stack">
        <Card title="App lock" icon={LockKeyhole}>
          <p>
            {secret
              ? 'Local encryption is enabled. Use the lock button or reload to lock.'
              : 'Add a passphrase to encrypt all your records on this device.'}
          </p>
          <div className="actions mt-4">
            <button className="btn" onClick={() => protect()}>
              {secret ? 'Change passphrase' : 'Enable encryption'}
            </button>
            {secret && (
              <button className="btn" onClick={() => protect(true)}>
                Turn off encryption
              </button>
            )}
          </div>
        </Card>
        <Card title="Backup & restore" icon={Database}>
          <p>
            Your records stay in this browser. Clearing site data removes them. Save a backup outside the
            browser regularly.
          </p>
          <div className="actions mt-4">
            <button className="btn" onClick={backup}>
              <Download size={16} />
              Encrypted backup
            </button>
            <button className="btn" onClick={restore}>
              <Upload size={16} />
              Restore
            </button>
          </div>
        </Card>
        <Card title="Offline access" icon={Smartphone}>
          <p>
            {failed
              ? 'Offline installation failed. Reconnect and reload to try again.'
              : ready
                ? 'Offline ready.'
                : 'Waiting for offline installation. Use the production build on localhost or HTTPS.'}{' '}
            {install
              ? 'Install Sankalp OS for quick access.'
              : 'You can also use Install app or Add to Home Screen in your browser menu.'}
          </p>
          {install && (
            <button
              className="btn mt-3"
              onClick={async () => {
                await promptEvent.prompt()
                promptEvent = null
                set(false)
              }}
            >
              Install app
            </button>
          )}
        </Card>
      </div>
    </div>
  )
}
