/**
 * Emergency ops tool: deletes every Dragonfly key that starts with a prefix.
 *
 * Usage:
 *   bun scripts/cache/purge-prefix.ts --prefix anime:full:v5        → dry run
 *   bun scripts/cache/purge-prefix.ts --prefix anime:full:v5 --yes  → delete
 *
 * @remarks NOT part of deploys: bump `CACHE_VERSIONS` instead (see AGENTS.md,
 * "Cache versions"). Matches every origin namespace and `:stale` copy of the
 * prefix. SCANs in pages and `UNLINK`s per page so the server never blocks.
 * Reads `REDIS_URL` (default `redis://localhost:6379`).
 */
import { Redis } from 'ioredis'
import { parsePurgeArgs } from './purge-args'

const SCAN_COUNT = 500

let args: ReturnType<typeof parsePurgeArgs>
try {
  args = parsePurgeArgs(process.argv.slice(2))
} catch (error) {
  console.error(`error: ${(error as Error).message}`)
  process.exit(1)
}

const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379')
let cursor = '0'
let matched = 0
let deleted = 0

do {
  const [next, keys] = await redis.scan(
    cursor,
    'MATCH',
    `${args.prefix}*`,
    'COUNT',
    SCAN_COUNT
  )
  cursor = next
  matched += keys.length
  if (args.confirmed && keys.length > 0) deleted += await redis.unlink(...keys)
} while (cursor !== '0')

console.log(`prefix: ${args.prefix}*`)
console.log(`matched: ${matched}`)
if (args.confirmed) console.log(`unlinked: ${deleted}`)
else console.log('dry run: pass --yes to delete')

redis.disconnect()
