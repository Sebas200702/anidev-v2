/**
 * Writes drafts for the news stories without an article. Nothing is published.
 *
 * Usage:
 *   bun scripts/news/compose.ts                 → up to 5 drafts
 *   bun scripts/news/compose.ts --limit 2
 *   bun scripts/news/compose.ts --dry           → print the writer's inputs
 *
 * @remarks Uses `DATABASE_URL`, `REDIS_URL` and the AI keys of the
 * environment.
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
