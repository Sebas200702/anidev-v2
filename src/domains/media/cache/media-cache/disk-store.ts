/**
 * @module domains/media/cache/media-cache/disk-store
 * @remarks Bounded local-disk LRU for optimized image bytes. Entries are raw
 * bytes plus a JSON sidecar (`<sha256>.meta` with `{ mimeType }`); when the
 * directory (bytes + sidecars) exceeds the budget (`MEDIA_CACHE_BUDGET_MB`,
 * default {@link OPTIMIZED_DISK_BUDGET_BYTES}) the least recently used entries
 * are evicted in the background (reads refresh `mtime`). The directory
 * (`MEDIA_CACHE_DIR`, default `<tmpdir>/anidev-optimized`) should be a mounted
 * volume in production so the cache survives deploys.
 * Writes are atomic (temp file + `rename`, sidecar first) so a concurrent
 * reader never sees bytes without metadata. All operations are best-effort:
 * disk failures degrade to cache misses (logged) and never break responses.
 */
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { env } from '@config/env'
import { FALLBACK_TTL_SECONDS } from '@media/constants'
import { logger } from '@utils/logger-util'
import { ensureDiskTotal, trackDiskWrite } from './disk-budget'
import { META_SUFFIX, TEMP_SUFFIX } from './disk-evict'
import {
  isDiskWriteBackedOff,
  noteDiskWriteFailure,
} from './disk-write-backoff'
import { scheduleTouch } from './disk-touch'
import type { OptimizedMedia } from '@media/types/media-types'

/** Maximum optimized-image disk usage in bytes (512 MiB). */
export const OPTIMIZED_DISK_BUDGET_BYTES = 512 * 1024 * 1024

export { enforceDiskBudget, waitForDiskEviction } from './disk-budget'
export { waitForDiskTouch } from './disk-touch'

/** Directory holding cached optimized images. */
const optimizedDiskDir = (): string =>
  env.MEDIA_CACHE_DIR ?? join(tmpdir(), 'anidev-optimized')

/** Byte budget of the cache directory. */
const diskBudgetBytes = (): number =>
  env.MEDIA_CACHE_BUDGET_MB
    ? env.MEDIA_CACHE_BUDGET_MB * 1024 * 1024
    : OPTIMIZED_DISK_BUDGET_BYTES

const fileFor = (dir: string, cacheKey: string): string =>
  join(dir, createHash('sha256').update(cacheKey).digest('hex'))

/** Writes via a unique temp name then `rename`, so readers see all or nothing. */
const writeAtomic = async (
  target: string,
  data: Buffer | string
): Promise<void> => {
  const temp = `${target}.${randomUUID()}${TEMP_SUFFIX}`
  try {
    await writeFile(temp, data)
    await rename(temp, target)
  } catch (error) {
    await unlink(temp).catch(() => {})
    throw error
  }
}

/**
 * Reads an optimized image from disk.
 *
 * @param cacheKey - Pre-built cache key
 * @param dir - Cache directory (defaults to {@link optimizedDiskDir})
 * @returns Cached {@link OptimizedMedia} or `null` on miss/corruption
 */
export const readOptimizedDisk = async (
  cacheKey: string,
  dir: string = optimizedDiskDir()
): Promise<OptimizedMedia | null> => {
  const file = fileFor(dir, cacheKey)
  const [fileResult, metaResult] = await Promise.allSettled([
    readFile(file),
    readFile(`${file}${META_SUFFIX}`, 'utf-8'),
  ])
  if (fileResult.status === 'rejected') {
    return null
  }
  try {
    if (metaResult.status === 'rejected') {
      throw metaResult.reason
    }
    const meta = JSON.parse(metaResult.value) as {
      mimeType?: unknown
      expiresAt?: unknown
    }
    if (typeof meta.mimeType !== 'string' || meta.mimeType === '') {
      throw new Error('invalid metadata')
    }
    const media = { buffer: fileResult.value, mimeType: meta.mimeType }
    if (typeof meta.expiresAt !== 'number') {
      scheduleTouch(file)
      return media
    }
    // An expired stand-in is a miss; the recompute overwrites it.
    if (meta.expiresAt <= Date.now()) return null
    scheduleTouch(file)
    return { ...media, isFallback: true }
  } catch {
    await Promise.all([
      unlink(file).catch(() => {}),
      unlink(`${file}${META_SUFFIX}`).catch(() => {}),
    ])
    return null
  }
}

/**
 * Writes an optimized image to disk; over-budget eviction runs in the background.
 *
 * @param cacheKey - Pre-built cache key
 * @param image - Optimized image to cache
 * @param dir - Cache directory (defaults to {@link optimizedDiskDir})
 */
export const writeOptimizedDisk = async (
  cacheKey: string,
  image: OptimizedMedia,
  dir: string = optimizedDiskDir()
): Promise<void> => {
  if (isDiskWriteBackedOff()) return
  try {
    await mkdir(dir, { recursive: true })
    await ensureDiskTotal(dir)
    const file = fileFor(dir, cacheKey)
    const meta = JSON.stringify({
      mimeType: image.mimeType,
      ...(image.isFallback && {
        expiresAt: Date.now() + FALLBACK_TTL_SECONDS * 1000,
      }),
    })
    // Sidecar first: a reader that finds the bytes is guaranteed its metadata.
    await writeAtomic(`${file}${META_SUFFIX}`, meta)
    await writeAtomic(file, image.buffer)
    trackDiskWrite(
      dir,
      image.buffer.byteLength + Buffer.byteLength(meta),
      diskBudgetBytes()
    )
  } catch (error) {
    noteDiskWriteFailure(error)
    logger.warn({ err: error }, 'Optimized disk cache write skipped')
  }
}
