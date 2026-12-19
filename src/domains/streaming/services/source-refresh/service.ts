/**
 * Episode source refresher — keeps stored provider URLs fresh.
 *
 * @module domains/streaming/services/source-refresh/service
 * @remarks
 * Provider stream links expire (e.g. `sun`: upstream `403 "Media link is
 * invalid or expired"`). Renewal is always silent: an aging cache entry is
 * refreshed behind the response, a dead link is re-resolved by the stream
 * proxy before it answers, and late providers are followed until complete.
 * Refs are stable (`{episodeId}.{provider}.{audio}`), so URLs already signed
 * for the client keep working and start serving the new link.
 *
 * Concurrent refreshes of one episode share a single request, and the stream
 * proxy can wait for the one in flight (bounded) before reading the row.
 * Never throws: `providerClient` already turns every failure into `false`.
 */
import {
  getCachedEpisodePlayback,
  setEpisodePlayback,
} from '@streaming/cache/episode-playback'
import {
  claimRefreshCooldown,
  clearPlaybackPending,
  markPlaybackPending,
} from '@streaming/cache/source-refresh-state'
import { buildEpisodePlayback } from '@streaming/services/episode-playback'
import { providerClient } from '@streaming/services/provider-client'
import {
  SOURCE_FOLLOW_INTERVAL_MS,
  SOURCE_FOLLOW_MAX_ATTEMPTS,
  SOURCE_REFRESH_COOLDOWN_MS,
  SOURCE_REFRESH_WAIT_MS,
  SOURCE_STALE_AFTER_MS,
} from './constants'
import type { SourceRefreshTarget } from './types'

const inFlight = new Map<number, Promise<boolean>>()
const lastAttemptAt = new Map<number, number>()
const lastComplete = new Map<number, boolean>()
const following = new Set<number>()

/** Clears in-flight and attempt state (intended for unit tests). */
export const resetSourceRefresher = (): void => {
  inFlight.clear()
  lastAttemptAt.clear()
  lastComplete.clear()
  following.clear()
}

const sleep = (ms: number): Promise<void> =>
  new Promise((done) => setTimeout(done, ms))

/**
 * Keeps asking the scraper (without forcing) until it reports every provider
 * done, so late providers land in the cache even when nobody is polling. One
 * follower per episode and a bounded number of asks; the pending flag is
 * cleared when it stops, so a viewer is never left waiting on a flag.
 */
const follow = async (target: SourceRefreshTarget): Promise<void> => {
  const { episodeId } = target
  if (following.has(episodeId)) return
  following.add(episodeId)
  try {
    for (let attempt = 0; attempt < SOURCE_FOLLOW_MAX_ATTEMPTS; attempt++) {
      await sleep(SOURCE_FOLLOW_INTERVAL_MS)
      await (inFlight.get(episodeId) ?? startRefresh(target, false))
      if (lastComplete.get(episodeId)) return
    }
  } finally {
    following.delete(episodeId)
    try {
      await clearPlaybackPending(episodeId)
    } catch {
      // The flag expires on its own.
    }
  }
}

export { isPlaybackPending } from '@streaming/cache/source-refresh-state'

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
  forceRefresh = true,
  mode: 'first' | 'all' = 'first'
): Promise<boolean> => {
  const { episodeId } = target
  lastAttemptAt.set(episodeId, Date.now())
  const marked = markPlaybackPending(episodeId)
  const request = providerClient
    .requestEpisodeResolve({ ...target, forceRefresh, mode })
    .then(
      async ({ resolved, complete, sources, subtitles }) => {
        await marked
        await storePlayback(target, { sources, subtitles, complete })
        lastComplete.set(episodeId, complete)
        if (complete) await clearPlaybackPending(episodeId)
        else {
          await markPlaybackPending(episodeId)
          void follow(target)
        }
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
   * Starts the cooldown-gated resolve without waiting for its result.
   *
   * @remarks
   * Same gate as {@link sourceRefresher.refreshInBackground} (an in-flight
   * refresh is joined, otherwise the shared cooldown is claimed), but the
   * scraper's answer is never awaited: only the claim is. Meant for the
   * playback endpoint, which answers at once and lets the player poll. Never
   * throws; a failed resolve clears its own pending flag.
   *
   * @param target - Episode coordinates
   * @returns `true` when a resolve is now running (started or joined);
   * `false` when the cooldown blocked it
   */
  async startInBackground(target: SourceRefreshTarget): Promise<boolean> {
    if (inFlight.has(target.episodeId)) return true
    if (!(await claimRefreshCooldown(target.episodeId))) return false
    this.refresh(target).catch(() => false)
    return true
  },

  /**
   * Complete resolve for a ref that is not in the cache.
   *
   * @remarks
   * A `first`-mode answer only carries the fastest providers, so the one a
   * player asked for may be missing; recovery needs every provider. A refresh
   * already in flight is awaited first (it may have the ref), then the full
   * resolve runs, not forced: the scraper reuses what it still holds.
   *
   * @param target - Episode coordinates
   * @param forceRefresh - Skip the scraper's own caches; for a link the
   * upstream just refused
   * @returns `true` when the answer carried sources
   */
  async resolveAll(
    target: SourceRefreshTarget,
    forceRefresh = false
  ): Promise<boolean> {
    await inFlight.get(target.episodeId)
    return startRefresh(target, forceRefresh, 'all')
  },

  /**
   * Silently renews an entry that is getting old, before its links die.
   *
   * @remarks
   * Meant to be fired without awaiting on an episode load: the viewer keeps
   * the cached sources and never sees the refresh. Shares the cooldown with
   * every other refresh path and never throws.
   *
   * @param target - Episode coordinates
   * @returns `true` when a refresh promoted sources; `false` when the entry
   * is fresh, missing, in cooldown or the refresh failed
   */
  async refreshIfStale(target: SourceRefreshTarget): Promise<boolean> {
    try {
      const cached = await getCachedEpisodePlayback(target.episodeId)
      if (!cached) return false
      if (Date.now() - cached.storedAt < SOURCE_STALE_AFTER_MS) return false
      return await this.refreshInBackground(target)
    } catch {
      return false
    }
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
