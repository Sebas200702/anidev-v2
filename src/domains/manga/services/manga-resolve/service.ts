/**
 * On-demand chapter resolve: asks the scraper wherever chapters are missing.
 *
 * @module domains/manga/services/manga-resolve/service
 * @remarks
 * The detail page is not the only entry point: the chapters API, the pages
 * API and the reader route all call this when a manga or language has no
 * stored chapters. It never waits for the scraper; callers answer `pending`
 * and the client polls. Never throws.
 */
import { mangaFullService } from '../manga-full'
import { mangaRefresher } from '../manga-refresh'
import type { MangaRefreshTarget } from '../manga-refresh'
import type { MangaChaptersState } from '../manga-chapters'

const isMissing = (state: MangaChaptersState, language?: string): boolean =>
  state.chapters.length === 0 ||
  (language !== undefined &&
    !state.languages.some((entry) => entry.language === language))

const buildTarget = async (
  malId: number,
  language?: string
): Promise<MangaRefreshTarget | undefined> => {
  try {
    const { value } = await mangaFullService.getMangaFullByMalId(malId)
    return {
      malId,
      title: value.title,
      synonyms: value.titles
        .filter((entry) => entry.type === 'synonym')
        .map((entry) => entry.title),
      language,
    }
  } catch {
    return undefined
  }
}

export const mangaResolveService = {
  /**
   * @param state - What the chapters service found
   * @param language - Language the caller wants, if any
   * @returns `state`, with `pending: true` while a resolve for the missing
   * manga or language runs (started now or already running)
   */
  async ensureChapters(
    malId: number,
    state: MangaChaptersState,
    language?: string
  ): Promise<MangaChaptersState> {
    if (!isMissing(state, language)) return state
    const target = await buildTarget(malId, language)
    if (!target) return state
    const running = await mangaRefresher.requestMissing(target)
    return { ...state, pending: state.pending || running }
  },

  /** Re-resolves one language whose stored chapters could not be served. */
  async refreshLanguage(malId: number, language: string): Promise<boolean> {
    const target = await buildTarget(malId, language)
    return target ? mangaRefresher.requestMissing(target) : false
  },
}
