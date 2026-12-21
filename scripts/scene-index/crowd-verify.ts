/**
 * Crowd scene verifier (S29): pops browser-contributed frame batches from
 * Dragonfly, spot-checks k random frames against the same source, stores the
 * accepted batches in `scene_frame` + `scene_coverage` and flags the IP of
 * rejected ones.
 *
 * Usage (repo root, env of the app: DATABASE_URL, REDIS_URL, ...):
 *   SCENE_APP_URL=http://localhost:4321 bun scripts/scene-index/crowd-verify.ts
 *     [--once] [--k 5] [--min-match 3]
 *
 * `--once` drains what is queued and exits; otherwise it blocks on the queue.
 * Our own failures (unresolvable source, network, database) requeue the batch
 * once and then drop it; they never flag an IP.
 *
 * @module scripts/scene-index/crowd-verify
 */
import { redis } from '@lib/cache'
import { COMMAND_TIMEOUT_MS } from '@lib/cache/client'
import { QUEUE_KEY } from '@search/services/scene-crowd'
import { Client } from 'pg'
import { afterFailure } from './crowd-logic'
import { blockSeconds, runLoop } from './crowd-loop'
import { parseEntry } from './crowd-payload'
import { processEntry } from './crowd-process'
import { releaseBatch } from './crowd-release'

const flag = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? process.argv[at + 1] : undefined
}

const popOnce = async (): Promise<string | null> => redis.rpop(QUEUE_KEY)
const popBlocking = async (): Promise<string | null> =>
  (await redis.brpop(QUEUE_KEY, blockSeconds(COMMAND_TIMEOUT_MS)))?.[1] ?? null

type Opts = { k: number; minMatch: number }

const handleRaw = async (raw: string, opts: Opts, db: Client) => {
  const entry = parseEntry(raw)
  if (!entry)
    return void console.log('crowd outcome=invalid (dropped, no flag)')
  const started = performance.now()
  const ms = () => Math.round(performance.now() - started)
  const where = `anime=${entry.animeId} ep=${entry.episode} range=${entry.startMs}-${entry.endMs}`
  try {
    const r = await processEntry(entry, opts, db)
    await releaseBatch(redis, entry)
    console.log(
      `crowd outcome=${r.outcome === 'accept' ? 'accepted' : 'rejected'} ` +
        `matches=${r.matches}/${r.checked} need=${r.required} bytes=${r.bytes} ` +
        `ms=${ms()} ${where} ` +
        `inserted=${r.inserted} flat=${r.flat} shared=${r.shared}`
    )
  } catch (e) {
    const action = afterFailure(entry)
    if (action === 'drop') await releaseBatch(redis, entry)
    if (action === 'retry')
      await redis.lpush(
        QUEUE_KEY,
        JSON.stringify({ ...entry, attempts: entry.attempts + 1 })
      )
    console.log(
      `crowd outcome=${action === 'retry' ? 'retry' : 'dropped'} ` +
        `ms=${ms()} ${where} error=${(e as Error).message}`
    )
  }
}

const main = async () => {
  const once = process.argv.includes('--once')
  const opts = {
    k: Number(flag('k') ?? 5),
    minMatch: Number(flag('min-match') ?? 3),
  }
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('Set DATABASE_URL')
  const db = new Client({ connectionString: url })
  await db.connect()
  let stop = false
  process.on('SIGINT', () => {
    stop = true
  })
  if (once) {
    for (;;) {
      const raw = await popOnce()
      if (raw === null) break
      await handleRaw(raw, opts, db)
    }
  } else {
    await runLoop({
      isStopped: () => stop,
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      log: (m, e) => console.error(m, (e as Error).message),
      backoffMs: 2_000,
      step: async () => {
        const raw = await popBlocking()
        if (raw !== null) await handleRaw(raw, opts, db)
      },
    })
  }
  await db.end()
  redis.disconnect()
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
