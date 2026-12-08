/**
 * @module domains/media/cache/media-cache/disk-store
 * @remarks Bounded local-disk LRU for optimized image bytes. Entries are raw
 * bytes plus a JSON sidecar (`<sha256>.meta` with `{ mimeType }`); when the
 * directory (bytes + sidecars) exceeds {@link OPTIMIZED_DISK_BUDGET_BYTES} the
 * least recently used entries are evicted first (reads refresh `mtime`).
 * Writes are atomic (temp file + `rename`, sidecar first) so a concurrent
 * reader never sees bytes without metadata. All operations are best-effort:
 * disk failures degrade to cache misses (logged) and never break responses.
 */
import { createHash, randomUUID } from 'node:crypto'
import {
  mkdir,
  readdir,
  readFile,
  rename,
  stat,
  unlink,
  utimes,
  writeFile,
} from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { logger } from '@utils/logger-util'
import type { OptimizedMedia } from '@media/types/media-types'

/** Maximum optimized-image disk usage in bytes (512 MiB). */
export const OPTIMIZED_DISK_BUDGET_BYTES = 512 * 1024 * 1024

const META_SUFFIX = '.meta'
const TEMP_SUFFIX = '.tmp'

/** Directory holding cached optimized images. */
export const optimizedDiskDir = (): string => join(tmpdir(), 'anidev-optimized')

const fileFor = (dir: string, cacheKey: string): string =>
  join(dir, createHash('sha256').update(cacheKey).digest('hex'))

/** Marks an entry as recently used so eviction is LRU, not FIFO. */
const touch = async (file: string): Promise<void> => {
  const now = new Date()
  await Promise.all([
    utimes(file, now, now).catch(() => {}),
    utimes(`${file}${META_SUFFIX}`, now, now).catch(() => {}),
  ])
}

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
  let buffer: Buffer
  try {
    buffer = await readFile(file)
  } catch {
    return null
  }
  try {
    const metaRaw = await readFile(`${file}${META_SUFFIX}`, 'utf-8')
    const meta = JSON.parse(metaRaw) as { mimeType?: unknown }
    if (typeof meta.mimeType !== 'string' || meta.mimeType === '') {
      throw new Error('invalid metadata')
    }
    await touch(file)
    return { buffer, mimeType: meta.mimeType }
  } catch {
    await unlink(file).catch(() => {})
    await unlink(`${file}${META_SUFFIX}`).catch(() => {})
    return null
  }
}

/**
 * Evicts least-recently-modified entries until the directory fits the budget.
 *
 * @param dir - Cache directory
 * @param budgetBytes - Maximum total bytes retained
 */
export const enforceDiskBudget = async (
  dir: string,
  budgetBytes: number = OPTIMIZED_DISK_BUDGET_BYTES
): Promise<void> => {
  try {
    const names = await readdir(dir)
    const candidates = names.filter(
      (name) => !name.endsWith(META_SUFFIX) && !name.endsWith(TEMP_SUFFIX)
    )
    const settled = await Promise.all(
      candidates.map(async (name) => {
        try {
          const [info, metaInfo] = await Promise.all([
            stat(join(dir, name)),
            stat(join(dir, `${name}${META_SUFFIX}`)).catch(() => undefined),
          ])
          if (!info.isFile()) return null
          return {
            name,
            size: info.size + (metaInfo?.size ?? 0),
            mtimeMs: info.mtimeMs,
          }
        } catch {
          // Skip unreadable entries; eviction is best-effort.
          return null
        }
      })
    )
    const entries = settled.filter(
      (entry): entry is NonNullable<typeof entry> => entry !== null
    )
    let total = entries.reduce((sum, entry) => sum + entry.size, 0)
    entries.sort((a, b) => a.mtimeMs - b.mtimeMs)
    const toEvict: typeof entries = []
    for (const entry of entries) {
      if (total <= budgetBytes) break
      toEvict.push(entry)
      total -= entry.size
    }
    if (toEvict.length > 0) {
      await Promise.all(
        toEvict.flatMap((entry) => [
          unlink(join(dir, entry.name)).catch(() => {}),
          unlink(join(dir, `${entry.name}${META_SUFFIX}`)).catch(() => {}),
        ])
      )
    }
  } catch (error) {
    logger.warn({ err: error, dir }, 'Optimized disk cache eviction failed')
  }
}

/**
 * Writes an optimized image to disk and enforces the byte budget.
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
  try {
    await mkdir(dir, { recursive: true })
    const file = fileFor(dir, cacheKey)
    // Sidecar first: a reader that finds the bytes is guaranteed its metadata.
    await writeAtomic(
      `${file}${META_SUFFIX}`,
      JSON.stringify({ mimeType: image.mimeType })
    )
    await writeAtomic(file, image.buffer)
    await enforceDiskBudget(dir)
  } catch (error) {
    logger.warn({ err: error }, 'Optimized disk cache write skipped')
  }
}
