#!/usr/bin/env node
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const mime = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
}
const port = Number(process.env.PORT || 4173)
createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  const file = path === '/' ? 'index.html' : path.slice(1)
  const data =
    /^[\w-]+\.(html|svg|js|css|webp)$/.test(file) &&
    (await readFile(new URL(`city/${file}`, import.meta.url)).catch(() => null))
  if (!data) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': mime[extname(file)] + '; charset=utf-8' })
  res.end(data)
}).listen(port, '127.0.0.1', () => console.log(`Sandbox Mafia · http://127.0.0.1:${port}/`))
