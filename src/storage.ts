import Dexie, { type Table } from 'dexie'
import { initial, uid, type Data } from './model'
export type Secret = { key: CryptoKey; salt: string }
type Cipher = { format: 'sankalp-1'; salt: string; iv: string; payload: string }
type Row = { revision: string; body: Data | Cipher }
const db = new Dexie('SankalpOS')
db.version(1).stores({ local: '' })
const table: Table<Row, string> = db.table('local')
let revision: string | undefined
const enc = new TextEncoder()
function encode(bytes: Uint8Array) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(s)
}
const decode = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n))
export async function derive(pass: string, salt = encode(random(16))): Promise<Secret> {
  const raw = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: decode(salt), iterations: 600000, hash: 'SHA-256' },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
  return { key, salt }
}
export async function seal(data: Data, { key, salt }: Secret): Promise<Cipher> {
  const iv = random(12)
  const bytes = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(JSON.stringify(data)),
  )
  return { format: 'sankalp-1', salt, iv: encode(iv), payload: encode(new Uint8Array(bytes)) }
}
export async function open(body: Cipher, pass: string) {
  try {
    if (body.format !== 'sankalp-1') throw Error()
    const secret = await derive(pass, body.salt)
    const bytes = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: decode(body.iv) },
      secret.key,
      decode(body.payload),
    )
    const data = JSON.parse(new TextDecoder().decode(bytes)) as Data
    const sample = initial()
    if (
      data.version !== 1 ||
      Object.keys(sample).some(
        (k) =>
          typeof data[k as keyof Data] !== typeof sample[k as keyof Data] ||
          Array.isArray(sample[k as keyof Data]) !== Array.isArray(data[k as keyof Data]),
      )
    )
      throw Error()
    return { data, secret }
  } catch {
    throw Error('Incorrect passphrase or invalid backup.')
  }
}
export async function read(updateRevision = true) {
  const row = await table.get('profile')
  if (updateRevision) revision = row?.revision
  return row?.body
}
export async function save(data: Data, secret?: Secret) {
  const row: Row = { revision: uid(), body: secret ? await seal(data, secret) : data }
  await db.transaction('rw', table, async () => {
    const prev = await table.get('profile')
    if (prev?.revision !== revision)
      throw Error('Another window changed this profile. Reload before continuing.')
    await table.put(row, 'profile')
  })
  revision = row.revision
}
export async function download(data: Data, pass: string) {
  const body = await seal(data, await derive(pass))
  const url = URL.createObjectURL(new Blob([JSON.stringify(body)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'Sankalp-' + new Date().toISOString().slice(0, 10) + '.sankalp'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
