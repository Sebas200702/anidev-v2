/**
 * LRU recency refresh for the optimized-image disk cache (reads bump `mtime`).
 *
 * @module domains/media/cache/media-cache/disk-touch
 */
import { utimes } from 'node:fs/promises'
import { META_SUFFIX } from './disk-evict'

/** Marks an entry as recently used so eviction is LRU, not FIFO. */
const touch = async (file: string): Promise<void> => {
  const now = new Date()
  await Promise.all([
    utimes(file, now, now).catch(() => {}),
    utimes(`${file}${META_SUFFIX}`, now, now).catch(() => {}),
  ])
}

const pendingTouches = new Set<Promise<void>>()

/** Schedules an LRU mtime refresh without blocking the HTTP response. */
export const scheduleTouch = (file: string): void => {
  const promise = touch(file)
    .catch(() => {})
    .finally(() => {
      pendingTouches.delete(promise)
    })
  pendingTouches.add(promise)
}

/** Waits for any in-flight background LRU mtime refreshes (for tests). */
export const waitForDiskTouch = async (): Promise<void> => {
  await Promise.all(pendingTouches)
}
