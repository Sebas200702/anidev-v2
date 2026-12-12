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
import { and, asc, gt, inArray, isNull, eq } from 'drizzle-orm'
import sharp from 'sharp'
import { db } from '../src/lib/db/client'
import { animeMedia } from '../src/lib/db/schemas/anime-media'

const DEFAULT_TYPES = ['banner', 'background', 'clearart']
const BATCH_SIZE = 200
const CONCURRENCY = 32
const FETCH_TIMEOUT_MS = 15_000

const types = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_TYPES

/** Bytes fetched first: image headers sit at the start of the file. */
const HEAD_BYTES = 65_535

/** Dimensions read from `bytes`, `undefined` when they are not enough. */
const readSize = async (bytes: ArrayBuffer) => {
  try {
    const { width, height } = await sharp(Buffer.from(bytes)).metadata()
    return width && height ? { width, height } : undefined
  } catch {
    return undefined
  }
}

/**
 * Pixel size of the image at `src`, `undefined` when it cannot be read.
 *
 * @remarks Tries the first {@link HEAD_BYTES} only (a ranged request; a server
 * that ignores `Range` answers 200 with the whole body, which also works) and
 * falls back to the complete file when the header was not enough.
 */
const measure = async (src: string) => {
  const get = (headers?: Record<string, string>) =>
    fetch(src, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
  try {
    const head = await get({ Range: `bytes=0-${HEAD_BYTES}` })
    if (!head.ok) return undefined
    const partial = await readSize(await head.arrayBuffer())
    if (partial || head.status === 200) return partial
    const full = await get()
    return full.ok ? await readSize(await full.arrayBuffer()) : undefined
  } catch {
    return undefined
  }
}

let cursor = 0
let measured = 0
let failed = 0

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

  for (let i = 0; i < rows.length; i += CONCURRENCY) {
    await Promise.all(
      rows.slice(i, i + CONCURRENCY).map(async ({ id, src }) => {
        const size = await measure(src)
        if (!size) {
          failed++
          return
        }
        await db.update(animeMedia).set(size).where(eq(animeMedia.id, id))
        measured++
      })
    )
  }
  console.log(`media dimensions: ${measured} measured, ${failed} failed`)
}

console.log(`done: ${measured} measured, ${failed} failed (types: ${types})`)
process.exit(0)
