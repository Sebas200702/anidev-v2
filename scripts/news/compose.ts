/**
 * Writes the news stories without an article. One without any doubt publishes
 * itself when `NEWS_AUTO_PUBLISH=true`; the rest wait in `/news/review`.
 *
 * Usage:
 *   bun scripts/news/compose.ts                 → up to 5 drafts
 *   bun scripts/news/compose.ts --limit 2
 *   bun scripts/news/compose.ts --dry           → print the writer's inputs
 *
 * @remarks Uses `DATABASE_URL`, `REDIS_URL` the AI keys and the
 * app variables of the environment (`APP_BASE_URL`, `NEWS_AUTO_PUBLISH`,
 * Cloudflare purge).
 */
import { parseArgs } from 'node:util'
import { composePending, previewPending } from '@news/services/composer'

const { values } = parseArgs({
  options: {
    dry: { type: 'boolean', default: false },
    limit: { type: 'string', default: '5' },
  },
})
const limit = Number(values.limit)
if (!Number.isInteger(limit) || limit < 1) {
  console.error('error: --limit takes a positive integer')
  process.exit(1)
}

const output = values.dry
  ? await previewPending({ limit })
  : await composePending({ limit })
console.log(JSON.stringify(output, null, 2))
process.exit(0)
