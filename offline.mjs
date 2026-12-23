import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

// Build a complete manifest from local output, including hashed JS, fonts and art.
const paths = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((file) => file.isFile() && file.name !== 'sw.js')
  .map((file) => join(file.parentPath, file.name).replaceAll('\\', '/'))
  .sort()
const digest = createHash('sha256')
for (const path of paths) digest.update(path).update(readFileSync(path))
const worker = readFileSync('worker.js', 'utf8')
const version = digest.update(worker).digest('hex').slice(0, 20)
const assets = paths.map((path) => path.slice(5))
writeFileSync(
  'dist/sw.js',
  'const cacheName="sankalp-' + version + '", assets=' + JSON.stringify(assets) + ';\n' + worker,
)
