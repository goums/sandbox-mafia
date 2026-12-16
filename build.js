import { cp, rm, writeFile } from 'node:fs/promises'
import { feeds } from './city/config.js'
const urls = process.env.ACTIVITY_FEEDS?.split(/\s+/).filter(Boolean) ?? feeds
if (!urls.length || urls.some((url) => new URL(url).protocol !== 'https:'))
  throw Error('Set HTTPS activity feeds')
await rm('dist', { recursive: true, force: true })
await cp('city', 'dist', { recursive: true })
await writeFile('dist/config.js', `export const feeds = ${JSON.stringify(urls)}\n`)
