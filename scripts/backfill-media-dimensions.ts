/**
 * Measures the pixel size of anime artwork and stores it in `anime_media`.
 *
 * Usage:
 *   bun scripts/backfill-media-dimensions.ts            # banner, background, clearart
 *   bun scripts/backfill-media-dimensions.ts clearart   # only the given media types
 *
 * @remarks Resumable and idempotent: only rows with a NULL `width` are read,
 * so a re-run continues where it stopped and retries the ones that failed.
 * Targets whatever `DATABASE_URL` points to, so run it against the local
 * database unless you mean to update the deployed one.
 */
import { readFileSync } from 'node:fs'
import { and, asc, gt, inArray, isNull, sql } from 'drizzle-orm'
import sharp from 'sharp'
import { db } from '../src/lib/db/client'
import { animeMedia } from '../src/lib/db/schemas/anime-media'

const DEFAULT_TYPES = ['banner', 'background', 'clearart']
const BATCH_SIZE = 2_000
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 200)
const FETCH_TIMEOUT_MS = 15_000
const ATTEMPTS = 3
/** Bytes fetched first: image headers sit at the start of the file. */
const HEAD_BYTES = 65_535

const types = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_TYPES

/**
 * Optional `user:pass@host:port` lines (one proxy each), from the file named
 * by `PROXY_FILE`. Kept out of the repo: it holds credentials. Requests are
 * spread over them round-robin; with none, requests go direct.
 */
const proxies = process.env.PROXY_FILE
  ? readFileSync(process.env.PROXY_FILE, 'utf8')
      .split(/\s+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `http://${line}`)
  : []
let nextProxy = 0
const takeProxy = (): string | undefined =>
  proxies.length ? proxies[nextProxy++ % proxies.length] : undefined

/** Dimensions read from `bytes`, `undefined` when they are not enough. */
const readSize = async (bytes: ArrayBuffer) => {
  try {
    const { width, height } = await sharp(Buffer.from(bytes)).metadata()
    return width && height ? { width, height } : undefined
  } catch {
    return undefined
  }
}

type Outcome = { size?: { width: number; height: number }; retry?: boolean }

/** One attempt through one proxy; `retry` marks a transport failure. */
const attempt = async (src: string): Promise<Outcome> => {
  const proxy = takeProxy()
  const get = (headers?: Record<string, string>) =>
    fetch(src, {
      headers,
      proxy,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    } as RequestInit)
  try {
    const head = await get({ Range: `bytes=0-${HEAD_BYTES}` })
    if (head.status === 404 || head.status === 410) return {}
    if (!head.ok) return { retry: true }
    const partial = await readSize(await head.arrayBuffer())
    if (partial || head.status === 200) return { size: partial }
    const full = await get()
    return full.ok
      ? { size: await readSize(await full.arrayBuffer()) }
      : { retry: true }
  } catch {
    return { retry: true }
  }
}

/**
 * Pixel size of the image at `src`, `undefined` when it cannot be read.
 *
 * @remarks Reads only the first {@link HEAD_BYTES} (a server ignoring `Range`
 * answers 200 with the whole body, which also works), falling back to the full
 * file. Transport failures (dead proxy, timeout, 429/5xx) retry through the
 * next proxy up to {@link ATTEMPTS} times; 404/410 are final.
 */
const measure = async (src: string) => {
  for (let i = 0; i < ATTEMPTS; i++) {
    const outcome = await attempt(src)
    if (!outcome.retry) return outcome.size
  }
  return undefined
}

/** Rows written by one UPDATE. */
const UPDATE_CHUNK = 250

/** Writes measured sizes in one UPDATE, retrying once on a transient error. */
const writeSizes = async (
  sizes: { id: number; width: number; height: number }[]
) => {
  const values = sql.join(
    sizes.map(
      ({ id, width, height }) =>
        sql`(${id}::int, ${width}::int, ${height}::int)`
    ),
    sql`, `
  )
  const update = () =>
    db.execute(
      sql`UPDATE anime_media AS m SET width = v.width, height = v.height
          FROM (VALUES ${values}) AS v(id, width, height) WHERE m.id = v.id`
    )
  try {
    await update()
  } catch {
    await update()
  }
}

let cursor = 0
let measured = 0
let failed = 0

/** Runs `task` over `items` keeping `CONCURRENCY` in flight at all times. */
const pool = async <T>(items: T[], task: (item: T) => Promise<void>) => {
  let index = 0
  const worker = async () => {
    while (index < items.length) await task(items[index++])
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
}

console.log(
  `backfill: ${types} | concurrency ${CONCURRENCY} | ${proxies.length} proxies`
)

for (;;) {
  const rows = await db
    .select({ id: animeMedia.id, src: animeMedia.src })
    .from(animeMedia)
    .where(
      and(
        inArray(animeMedia.mediaType, types),
        isNull(animeMedia.width),
        gt(animeMedia.id, cursor)
      )
    )
    .orderBy(asc(animeMedia.id))
    .limit(BATCH_SIZE)
  if (rows.length === 0) break
  cursor = rows[rows.length - 1].id

  const sizes: { id: number; width: number; height: number }[] = []
  await pool(rows, async ({ id, src }) => {
    const size = await measure(src)
    if (size) sizes.push({ id, ...size })
    else failed++
  })
  // One UPDATE per chunk: per-row updates from every worker exhaust the DB
  // pool, while one huge UPDATE trips the 10 s statement timeout.
  for (let i = 0; i < sizes.length; i += UPDATE_CHUNK) {
    await writeSizes(sizes.slice(i, i + UPDATE_CHUNK))
  }
  measured += sizes.length
  console.log(`media dimensions: ${measured} measured, ${failed} failed`)
}

console.log(`done: ${measured} measured, ${failed} failed (types: ${types})`)
process.exit(0)
