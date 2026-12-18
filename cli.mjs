#!/usr/bin/env node
if (process.argv[2] === 'feed') await import('./dist-server/cli.mjs')
else await import('./serve.js')
