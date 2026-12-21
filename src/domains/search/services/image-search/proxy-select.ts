/**
 * Round-robin selection with cooldowns for the proxy pool.
 *
 * @module domains/search/services/image-search/proxy-select
 */

import type { ProxyEntry } from './types'

/**
 * Index of the next proxy: the first one out of cooldown from `cursor`, else
 * the one whose cooldown expires soonest; `-1` for an empty pool.
 */
export function pickProxyIndex(
  entries: ProxyEntry[],
  cursor: number,
  currentTime: number
): number {
  if (entries.length === 0) {
    return -1
  }

  for (let offset = 0; offset < entries.length; offset += 1) {
    const idx = (cursor + offset) % entries.length
    const entry = entries[idx]
    if (entry && entry.cooldownUntil <= currentTime) {
      return idx
    }
  }

  // All entries are in cooldown; pick the one whose cooldown expires soonest.
  let earliestIdx = 0
  let earliestUntil = entries[0]?.cooldownUntil ?? Number.POSITIVE_INFINITY
  for (let i = 1; i < entries.length; i += 1) {
    const entry = entries[i]
    if (entry && entry.cooldownUntil < earliestUntil) {
      earliestUntil = entry.cooldownUntil
      earliestIdx = i
    }
  }
  return earliestIdx
}
