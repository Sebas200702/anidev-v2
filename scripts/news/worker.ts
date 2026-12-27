/**
 * Long-lived news composer: calls `composePending` on an interval. What
 * publishes is decided by the service, not here.
 *
 * Usage: `bun scripts/news/worker.ts [--once]`
 *
 * @remarks Env of `compose.ts`, plus `NEWS_WORKER_INTERVAL_MINUTES` (default
 * 30, minimum 5) and `NEWS_WORKER_LIMIT` (default 5).
 *
 * @module scripts/news/worker
 */
import { env } from '@config/env'
import { composePending } from '@news/services/composer'
import { advisoryLock } from './worker/lock'
import { describeError, runWorker } from './worker/loop'
import { readSettings } from './worker/settings'

const stop = new AbortController()
process.on('SIGTERM', () => stop.abort())
process.on('SIGINT', () => stop.abort())

runWorker({
  ...readSettings(env),
  compose: composePending,
  withLock: advisoryLock(env.DATABASE_URL),
  log: (line) => console.log(line),
  signal: stop.signal,
  once: process.argv.includes('--once'),
})
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error(`news-worker fatal error=${describeError(error)}`)
    process.exit(1)
  })
