/**
 * LRU cache of enhanced still images (manga pages), keyed by page + settings.
 *
 * @module domains/player/filters/still-cache/service
 */
import { STILL_CACHE_SIZE } from '@player/filters/constants'

/** Controls returned by `createStillCache`. */
export interface StillCache<T> {
  get(pageKey: string, settingsKey: string): T | undefined
  set(pageKey: string, settingsKey: string, value: T): void
  clear(): void
}

/**
 * Creates the cache.
 *
 * @param size - Maximum entries kept.
 * @param release - Called for each evicted or cleared value (for example
 * `ImageBitmap.close`).
 */
export function createStillCache<T>(
  size: number = STILL_CACHE_SIZE,
  release?: (value: T) => void
): StillCache<T> {
  const entries = new Map<string, T>()
  const keyOf = (page: string, settings: string) => `${page}\u0000${settings}`
  return {
    get(pageKey, settingsKey) {
      const key = keyOf(pageKey, settingsKey)
      const value = entries.get(key)
      if (value === undefined) return undefined
      entries.delete(key)
      entries.set(key, value)
      return value
    },
    set(pageKey, settingsKey, value) {
      const key = keyOf(pageKey, settingsKey)
      const previous = entries.get(key)
      if (previous !== undefined) release?.(previous)
      entries.delete(key)
      entries.set(key, value)
      while (entries.size > size) {
        const oldest = entries.keys().next().value as string
        const evicted = entries.get(oldest) as T
        entries.delete(oldest)
        release?.(evicted)
      }
    },
    clear() {
      for (const value of entries.values()) release?.(value)
      entries.clear()
    },
  }
}
