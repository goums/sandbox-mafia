import { feedMain } from './feed/cli'

feedMain(process.argv.slice(3)).catch((error) => {
  console.error(String(error.message ?? error))
  process.exit(1)
})
