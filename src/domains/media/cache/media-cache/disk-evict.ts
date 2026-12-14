/**
 * @module domains/media/cache/media-cache/disk-evict
 * @remarks Directory scan and LRU eviction primitives of the optimized-image
 * disk cache. Stateless; byte accounting lives in `disk-budget`.
 */
import { readdir, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'

export const META_SUFFIX = '.meta'
export const TEMP_SUFFIX = '.tmp'

interface DiskEntry {
  name: string
  size: number
  mtimeMs: number
}

/** Lists cache entries (bytes + sidecar size, mtime); throws if unreadable. */
export const scanEntries = async (dir: string): Promise<DiskEntry[]> => {
  const names = await readdir(dir)
  const candidates = names.filter(
    (name) => !name.endsWith(META_SUFFIX) && !name.endsWith(TEMP_SUFFIX)
  )
  const settled = await Promise.all(
    candidates.map(async (name): Promise<DiskEntry | null> => {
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
        // Skip unreadable entries; accounting is best-effort.
        return null
      }
    })
  )
  return settled.filter((entry): entry is DiskEntry => entry !== null)
}

/**
 * Rescans `dir` and evicts least-recently-modified entries until at most
 * `targetBytes` remain. @returns The real on-disk byte total after eviction.
 *
 * @param dir - Cache directory
 * @param targetBytes - Maximum total bytes retained
 */
export const evictTo = async (
  dir: string,
  targetBytes: number
): Promise<number> => {
  const entries = await scanEntries(dir)
  let total = entries.reduce((sum, entry) => sum + entry.size, 0)
  entries.sort((a, b) => a.mtimeMs - b.mtimeMs)
  const toEvict: DiskEntry[] = []
  for (const entry of entries) {
    if (total <= targetBytes) break
    toEvict.push(entry)
    total -= entry.size
  }
  await Promise.all(
    toEvict.flatMap((entry) => [
      unlink(join(dir, entry.name)).catch(() => {}),
      unlink(join(dir, `${entry.name}${META_SUFFIX}`)).catch(() => {}),
    ])
  )
  return total
}
