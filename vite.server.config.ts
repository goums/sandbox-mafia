import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    ssr: 'server/cli.ts',
    outDir: 'dist-server',
    target: 'node20',
    minify: false,
    rollupOptions: { output: { entryFileNames: '[name].mjs' } },
  },
  ssr: { noExternal: true },
})
