/**
 * Staleness and cooldown probes for the source refresher.
 *
 * @module domains/streaming/services/source-refresh/staleness
 */
import { getCachedEpisodePlayback } from '@streaming/cache/episode-playback'
import { SOURCE_REFRESH_COOLDOWN_MS, SOURCE_STALE_AFTER_MS } from './constants'
import { refreshState } from './state'
import type { SourceRefreshTarget } from './types'

/** Waits for the episode's in-flight refresh, bounded by `timeoutMs`. */
export const waitForPendingRefresh = async (
  episodeId: number,
  timeoutMs: number
): Promise<boolean> => {
  const pending = refreshState.inFlight.get(episodeId)
  if (!pending) return false
  let timer: ReturnType<typeof setTimeout> | undefined
  const bound = new Promise<void>((done) => {
    timer = setTimeout(done, timeoutMs)
  })
  await Promise.race([pending.then(() => undefined), bound])
  clearTimeout(timer)
  return true
}

/** Whether a refresh was attempted within the cooldown window. */
export const wasAttemptedWithinCooldown = (episodeId: number): boolean => {
  const attemptedAt = refreshState.lastAttemptAt.get(episodeId)
  if (attemptedAt === undefined) return false
  return Date.now() - attemptedAt <= SOURCE_REFRESH_COOLDOWN_MS
}

/** Runs `refresh` only when the cached entry is old; never throws. */
export const refreshWhenStale = async (
  target: SourceRefreshTarget,
  refresh: (target: SourceRefreshTarget) => Promise<boolean>
): Promise<boolean> => {
  try {
    const cached = await getCachedEpisodePlayback(target.episodeId)
    if (!cached) return false
    if (Date.now() - cached.storedAt < SOURCE_STALE_AFTER_MS) return false
    return await refresh(target)
  } catch {
    return false
  }
}
