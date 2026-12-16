/**
 * Hashes anime artwork (SHA-256 + pHash + dHash) into `anime_media_hash`.
 *
 * Usage:
 *   bun scripts/backfill-media-hashes.ts                  # every media type
 *   bun scripts/backfill-media-hashes.ts poster banner    # only these types
 *   bun scripts/backfill-media-hashes.ts --limit 200      # stop after N rows
 *   bun scripts/backfill-media-hashes.ts --retry-failed   # also redo failures
 *   bun scripts/backfill-media-hashes.ts --host image.tmdb.org  # repeatable
 *   bun scripts/backfill-media-hashes.ts --original       # never use reduced
 *       variants (see below)
 *   bun scripts/backfill-media-hashes.ts --other-hosts    # all hosts but the
 *       five big ones (MAJOR_HOSTS in ./backfill-media-hashes/store.ts)
 *   bun scripts/backfill-media-hashes.ts --include-adult  # also adult anime
 *       (default skips them; search excludes adult rows at query time anyway)
 *
 * Variants: image.tmdb.org (`/t/p/w500/`) and artworks.thetvdb.com (`_t` thumbs)
 * are downloaded reduced (SHA-256 is then of the reduced bytes; falls back to
 * the original on 403/404). `--original` forces originals. The stored `src`
 * is always the catalog URL.
 *
 * Run one process per host to parallelise across CDNs.
 *
 * Env: `CONCURRENCY` (default 64), `PROXY_FILE` (optional `user:pass@host:port`
 * lines, round-robin).
 *
 * @remarks Resumable and idempotent: it reads non-adult (unless `--include-adult`)
 * `anime_media` rows with no hash row, a stale `src`, an older `hash_version` (and, with
 * `--retry-failed`, status `failed`), so a restart continues where it stopped.
 * Targets whatever `DATABASE_URL` points to: use the local database.
 * Helpers live in `./backfill-media-hashes/`.
 */
import { hashOne, proxies } from './backfill-media-hashes/download'
import { createProgress } from './backfill-media-hashes/progress'
import {
  countPending,
  pendingFilter,
  selectBatch,
  writeAll,
} from './backfill-media-hashes/store'
import type { Done } from './backfill-media-hashes/types'

const BATCH_SIZE = 1_000
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 64)

const args = process.argv.slice(2)
const retryFailed = args.includes('--retry-failed')
const limitAt = args.indexOf('--limit')
const limit = limitAt >= 0 ? Number(args[limitAt + 1]) : Infinity
const otherHosts = args.includes('--other-hosts')
const includeAdult = args.includes('--include-adult')
const reduced = !args.includes('--original')
const hosts = args.flatMap((a, i) => (a === '--host' ? [args[i + 1]] : []))
const valueAt = new Set(
  args.flatMap((a, i) => (a === '--limit' || a === '--host' ? [i + 1] : []))
)
const types = args.filter((a, i) => !a.startsWith('--') && !valueAt.has(i))
if (hosts.some((h) => !h || h.startsWith('--'))) {
  throw new Error('--host needs a hostname')
}

const pool = async <T>(items: T[], task: (item: T) => Promise<void>) => {
  let index = 0
  const worker = async () => {
    while (index < items.length) await task(items[index++])
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
}

const filter = pendingFilter(
  types,
  retryFailed,
  { hosts, otherHosts },
  includeAdult
)
const total = await countPending(filter)
const target = Math.min(Number(total), limit)
console.log(
  `backfill hashes: ${total} pending (target ${target}) | types ${types.join(',') || 'all'} | hosts ${[...hosts, ...(otherHosts ? ['(other)'] : [])].join(',') || 'all'} | concurrency ${CONCURRENCY} | ${includeAdult ? 'incl. adult' : 'non-adult only'} | variant: ${reduced ? 'reduced' : 'original'} | ${proxies.length} proxies`
)

const started = Date.now()
const logProgress = createProgress(target, started)
let cursor = 0
let ok = 0
let failed = 0

while (ok + failed < target) {
  const take = Math.min(BATCH_SIZE, target - ok - failed)
  const rows = await selectBatch(filter, cursor, take)
  if (rows.length === 0) break
  cursor = rows[rows.length - 1].id

  const done: Done[] = []
  await pool(rows, async (r) => {
    const row = { id: r.id, animeId: r.anime_id, src: r.src }
    const result = await hashOne(row.src, reduced)
    done.push({ row, result })
    if (result.ok) ok++
    else failed++
    logProgress(ok, failed)
  })
  await writeAll(done)
}

const secs = (Date.now() - started) / 1000
console.log(
  `done: ${ok} ok, ${failed} failed in ${secs.toFixed(1)}s (${((ok + failed) / secs).toFixed(1)} img/s)`
)
process.exit(0)
