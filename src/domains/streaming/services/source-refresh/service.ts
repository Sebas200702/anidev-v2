/**
 * Episode source refresher — keeps stored provider URLs fresh.
 *
 * @module domains/streaming/services/source-refresh/service
 * @remarks Behavior notes live in `./run.ts`; this file is the public facade.
 */
import { claimRefreshCooldown } from '@streaming/cache/source-refresh-state'
import { SOURCE_REFRESH_WAIT_MS } from './constants'
import { startRefresh } from './run'
import {
  refreshWhenStale,
  waitForPendingRefresh,
  wasAttemptedWithinCooldown,
} from './staleness'
import { refreshState } from './state'
import type { SourceRefreshTarget } from './types'

export { isPlaybackPending } from '@streaming/cache/source-refresh-state'
export { resetSourceRefresher } from './state'

export const sourceRefresher = {
  /**
   * Re-resolves one episode's sources through the provider service.
   *
   * @param target - Episode coordinates
   * @returns `true` when the service promoted fresh sources. Not gated by
   * the cooldown (lazy and forced refreshes always run).
   */
  refresh(target: SourceRefreshTarget): Promise<boolean> {
    return refreshState.inFlight.get(target.episodeId) ?? startRefresh(target)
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
    return (
      refreshState.inFlight.get(target.episodeId) ?? startRefresh(target, false)
    )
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
    const running = refreshState.inFlight.get(target.episodeId)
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
    if (refreshState.inFlight.has(target.episodeId)) return true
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
    await refreshState.inFlight.get(target.episodeId)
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
    return refreshWhenStale(target, (t) => this.refreshInBackground(t))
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
    return waitForPendingRefresh(episodeId, timeoutMs)
  },

  /**
   * @param episodeId - Surrogate `episode.id`
   * @returns `true` when a refresh was attempted within the cooldown
   */
  wasRefreshedRecently(episodeId: number): boolean {
    return wasAttemptedWithinCooldown(episodeId)
  },
}
