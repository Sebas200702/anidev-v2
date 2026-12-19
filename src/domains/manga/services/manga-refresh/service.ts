/**
 * Manga chapter refresher — keeps stored chapter sources fresh, silently.
 *
 * @module domains/manga/services/manga-refresh/service
 * @remarks
 * Mirrors the episode source refresher: concurrent refreshes of one manga
 * share a single scraper request, the pending flag is set when a refresh
 * STARTS (so the polling endpoint sees it) and cleared when the scraper
 * settles, and the page-load refresh is gated by a shared cooldown. Never
 * throws: `mangaProviderClient` already turns every failure into a neutral
 * result.
 */
import {
  claimMangaRefreshCooldown,
  clearMangaPending,
  markMangaPending,
} from '@manga/cache/manga-source-state'
import { mangaProviderClient } from '@manga/services/manga-provider-client'
import { MANGA_REFRESH_WAIT_MS } from './constants'
import type { MangaRefreshTarget } from './types'

const inFlight = new Map<number, Promise<boolean>>()

/** Clears in-flight state (intended for unit tests). */
export const resetMangaRefresher = (): void => {
  inFlight.clear()
}

const startRefresh = (target: MangaRefreshTarget): Promise<boolean> => {
  const { malId } = target
  const marked = markMangaPending(malId)
  const request = mangaProviderClient
    .requestChaptersResolve({ ...target, forceRefresh: true })
    .then(
      async ({ resolved, complete }) => {
        await marked
        if (complete) await clearMangaPending(malId)
        else await markMangaPending(malId)
        return resolved
      },
      async () => {
        await marked
        await clearMangaPending(malId)
        return false
      }
    )
    .finally(() => inFlight.delete(malId))
  inFlight.set(malId, request)
  return request
}

export const mangaRefresher = {
  /**
   * Re-resolves the chapters of one manga through the provider service.
   *
   * @returns `true` when the service promoted fresh chapter sources. Not
   * gated by the cooldown (lazy and forced refreshes always run).
   */
  refresh(target: MangaRefreshTarget): Promise<boolean> {
    return inFlight.get(target.malId) ?? startRefresh(target)
  },

  /**
   * Page-load refresh when chapters already exist, gated by the shared
   * cooldown so visitors and instances do not each re-scrape. An in-flight
   * refresh is joined without touching the cooldown.
   */
  async refreshInBackground(target: MangaRefreshTarget): Promise<boolean> {
    const running = inFlight.get(target.malId)
    if (running) return running
    if (!(await claimMangaRefreshCooldown(target.malId))) return false
    return this.refresh(target)
  },

  /**
   * Waits for the manga's in-flight refresh, if any.
   *
   * @param timeoutMs - Upper bound; past it the caller goes on with what is
   * stored
   * @returns `true` when a refresh was in flight (rows may have changed)
   */
  async waitForPending(
    malId: number,
    timeoutMs = MANGA_REFRESH_WAIT_MS
  ): Promise<boolean> {
    const pending = inFlight.get(malId)
    if (!pending) return false
    let timer: ReturnType<typeof setTimeout> | undefined
    const bound = new Promise<void>((done) => {
      timer = setTimeout(done, timeoutMs)
    })
    await Promise.race([pending.then(() => undefined), bound])
    clearTimeout(timer)
    return true
  },
}
