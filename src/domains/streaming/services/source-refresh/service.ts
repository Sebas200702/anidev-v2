/**
 * Episode source refresher — keeps stored provider URLs fresh.
 *
 * @module domains/streaming/services/source-refresh/service
 * @remarks
 * Provider stream links expire (e.g. `sun`: upstream `403 "Media link is
 * invalid or expired"`), so every episode load asks the provider service to
 * re-resolve that episode (`forceRefresh`). The service upserts
 * `episode_source` on `(episode_id, provider, audio)`, keeping each row `id`,
 * so URLs already signed for the client stay valid and start serving the new
 * link.
 *
 * Concurrent refreshes of one episode share a single request, and the stream
 * proxy can wait for the one in flight (bounded) before reading the row.
 * Never throws: `providerClient` already turns every failure into `false`.
 */
import { setEpisodePlayback } from '../../cache/episode-playback'
import {
  claimRefreshCooldown,
  clearPlaybackPending,
  markPlaybackPending,
} from '../../cache/source-refresh-state'
import { buildEpisodePlayback } from '../episode-playback'
import { providerClient } from '../provider-client'
import { SOURCE_REFRESH_COOLDOWN_MS, SOURCE_REFRESH_WAIT_MS } from './constants'
import type { SourceRefreshTarget } from './types'

const inFlight = new Map<number, Promise<boolean>>()
const lastAttemptAt = new Map<number, number>()

/** Clears in-flight and attempt state (intended for unit tests). */
export const resetSourceRefresher = (): void => {
  inFlight.clear()
  lastAttemptAt.clear()
}

export { isPlaybackPending } from '../../cache/source-refresh-state'

/** Caches what the scraper resolved; a cache failure never fails the refresh. */
const storePlayback = async (
  target: SourceRefreshTarget,
  resolved: Parameters<typeof buildEpisodePlayback>[1]
): Promise<void> => {
  try {
    await setEpisodePlayback(buildEpisodePlayback(target, resolved))
  } catch {
    // The cache is an accelerator; the next request resolves again.
  }
}

/**
 * Runs one forced refresh. The pending flag is set when it STARTS (so the
 * polling endpoint sees it while the scraper works) and cleared when the
 * scraper settles, unless it reports unfinished providers.
 */
const startRefresh = (
  target: SourceRefreshTarget,
  forceRefresh = true
): Promise<boolean> => {
  const { episodeId } = target
  lastAttemptAt.set(episodeId, Date.now())
  const marked = markPlaybackPending(episodeId)
  const request = providerClient
    .requestEpisodeResolve({ ...target, forceRefresh })
    .then(
      async ({ resolved, complete, sources, subtitles }) => {
        await marked
        await storePlayback(target, { sources, subtitles, complete })
        if (complete) await clearPlaybackPending(episodeId)
        else await markPlaybackPending(episodeId)
        return resolved
      },
      async () => {
        await marked
        await clearPlaybackPending(episodeId)
        return false
      }
    )
    .finally(() => inFlight.delete(episodeId))
  inFlight.set(episodeId, request)
  return request
}

export const sourceRefresher = {
  /**
   * Re-resolves one episode's sources through the provider service.
   *
   * @param target - Episode coordinates
   * @returns `true` when the service promoted fresh sources. Not gated by
   * the cooldown (lazy and forced refreshes always run).
   */
  refresh(target: SourceRefreshTarget): Promise<boolean> {
    return inFlight.get(target.episodeId) ?? startRefresh(target)
  },

  /**
   * Follows a resolve the scraper is still running, without forcing a new one.
   *
   * @remarks
   * The scraper keeps late providers in its live snapshot and no longer
   * persists them, so the player's polling asks again until `complete`. A
   * refresh already in flight is joined. Not gated by the page-load cooldown.
   *
   * @param target - Episode coordinates
   * @returns `true` when the answer carried sources
   */
  poll(target: SourceRefreshTarget): Promise<boolean> {
    return inFlight.get(target.episodeId) ?? startRefresh(target, false)
  },

  /**
   * Page-load refresh when sources already exist, gated by the shared
   * cooldown so concurrent visitors and instances do not each re-scrape.
   *
   * @remarks
   * An in-flight refresh is joined without touching the cooldown. A Dragonfly
   * outage allows the refresh (fail-open); in-process dedupe still applies.
   *
   * @param target - Episode coordinates
   * @returns `true` when sources were promoted; `false` when skipped by the
   * cooldown or the service failed
   */
  async refreshInBackground(target: SourceRefreshTarget): Promise<boolean> {
    const running = inFlight.get(target.episodeId)
    if (running) return running
    if (!(await claimRefreshCooldown(target.episodeId))) return false
    return this.refresh(target)
  },

  /**
   * Waits for the episode's in-flight refresh, if any.
   *
   * @param episodeId - Surrogate `episode.id`
   * @param timeoutMs - Upper bound; past it the caller goes on with the
   * stored row
   * @returns `true` when a refresh was in flight (the row may have changed)
   */
  async waitForPending(
    episodeId: number,
    timeoutMs = SOURCE_REFRESH_WAIT_MS
  ): Promise<boolean> {
    const pending = inFlight.get(episodeId)
    if (!pending) return false
    let timer: ReturnType<typeof setTimeout> | undefined
    const bound = new Promise<void>((done) => {
      timer = setTimeout(done, timeoutMs)
    })
    await Promise.race([pending.then(() => undefined), bound])
    clearTimeout(timer)
    return true
  },

  /**
   * @param episodeId - Surrogate `episode.id`
   * @returns `true` when a refresh was attempted within the cooldown
   */
  wasRefreshedRecently(episodeId: number): boolean {
    const attemptedAt = lastAttemptAt.get(episodeId)
    if (attemptedAt === undefined) return false
    return Date.now() - attemptedAt <= SOURCE_REFRESH_COOLDOWN_MS
  },
}
