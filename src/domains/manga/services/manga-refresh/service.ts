/**
 * Manga chapter refresher — keeps stored chapter sources fresh, silently.
 *
 * @module domains/manga/services/manga-refresh/service
 * @remarks
 * Mirrors the episode source refresher: concurrent refreshes of one manga
 * language share a single scraper request, the pending flag is set when a
 * refresh STARTS (so the polling endpoint sees it) and cleared when the
 * scraper settles, and background refreshes are gated by a shared cooldown.
 * In-flight state, pending flag and cooldown are keyed by manga AND language;
 * a full refresh (no language) covers every language, so a language request
 * made while one runs joins it. Never throws: `mangaProviderClient` already
 * turns every failure into a neutral result.
 */
import {
  claimMangaRefreshCooldown,
  clearMangaPending,
  markMangaPending,
} from '../../cache/manga-source-state'
import { mangaProviderClient } from '../manga-provider-client'
import { MANGA_MISSING_COOLDOWN_SECONDS, MANGA_REFRESH_ALL } from './constants'
import type { MangaRefreshTarget } from './types'

const inFlight = new Map<string, Promise<boolean>>()

const flightKey = (malId: number, language?: string): string =>
  `${malId}:${language ?? MANGA_REFRESH_ALL}`

/** The refresh that already covers `language` of `malId`, if any. */
const findRunning = (
  malId: number,
  language?: string
): Promise<boolean> | undefined =>
  inFlight.get(flightKey(malId)) ?? inFlight.get(flightKey(malId, language))

/** Clears in-flight state (intended for unit tests). */
export const resetMangaRefresher = (): void => {
  inFlight.clear()
}

const startRefresh = (target: MangaRefreshTarget): Promise<boolean> => {
  const { malId, language, ...rest } = target
  const key = flightKey(malId, language)
  const marked = markMangaPending(malId, language)
  const request = mangaProviderClient
    .requestChaptersResolve({
      ...rest,
      malId,
      ...(language ? { languages: [language] } : {}),
      forceRefresh: true,
    })
    .then(
      async ({ resolved, complete }) => {
        await marked
        if (complete) await clearMangaPending(malId, language)
        else await markMangaPending(malId, language)
        return resolved
      },
      async () => {
        await marked
        await clearMangaPending(malId, language)
        return false
      }
    )
    .finally(() => inFlight.delete(key))
  inFlight.set(key, request)
  return request
}

export const mangaRefresher = {
  /**
   * Re-resolves the chapters of one manga (or one of its languages) through
   * the provider service.
   *
   * @returns `true` when the service promoted fresh chapter sources. Not
   * gated by the cooldown (lazy and forced refreshes always run).
   */
  refresh(target: MangaRefreshTarget): Promise<boolean> {
    return findRunning(target.malId, target.language) ?? startRefresh(target)
  },

  /**
   * Page-load refresh when chapters already exist, gated by the shared
   * cooldown so visitors and instances do not each re-scrape. An in-flight
   * refresh is joined without touching the cooldown.
   */
  async refreshInBackground(target: MangaRefreshTarget): Promise<boolean> {
    const running = findRunning(target.malId, target.language)
    if (running) return running
    if (!(await claimMangaRefreshCooldown(target.malId, target.language))) {
      return false
    }
    return this.refresh(target)
  },

  /**
   * Starts (or joins) the resolve of a language nothing is stored for. Does
   * not wait for the scraper: the caller answers `pending` and the client
   * polls. Gated by a short per-language cooldown so a retry can run again
   * soon without every visitor re-scraping.
   *
   * @returns `true` when a resolve is running for that language (joined or
   * just started), `false` while the cooldown holds and none is running
   */
  async requestMissing(target: MangaRefreshTarget): Promise<boolean> {
    if (findRunning(target.malId, target.language)) return true
    // Own cooldown scope: a settled-but-empty page-load refresh (long
    // cooldown) must not block the retry of a language that has nothing.
    const claimed = await claimMangaRefreshCooldown(
      target.malId,
      `${target.language ?? MANGA_REFRESH_ALL}:missing`,
      MANGA_MISSING_COOLDOWN_SECONDS
    )
    if (!claimed) return false
    void this.refresh(target)
    return true
  },
}
