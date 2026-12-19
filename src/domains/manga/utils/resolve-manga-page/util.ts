/**
 * Loads the chapters the manga detail page needs, silently.
 *
 * @module domains/manga/utils/resolve-manga-page/util
 * @remarks
 * Loads the stored chapters. A refresh is
 * always requested in the background (cooldown-gated) and NEVER awaited: when
 * nothing is stored the state carries `refreshing` so the page renders a
 * "searching" notice and the client polls until the chapters arrive.
 */
import { mangaChaptersService } from '@manga/services/manga-chapters'
import type { MangaChaptersState } from '@manga/services/manga-chapters'
import { mangaRefresher } from '@manga/services/manga-refresh'
import type { MangaFullDetails } from '@manga/types'

/** What the scraper needs to look for the chapters of `manga`. */
export const toRefreshTarget = ({
  malId,
  title,
  titles,
}: Pick<MangaFullDetails, 'malId' | 'title' | 'titles'>) => ({
  malId,
  title,
  synonyms: titles
    .filter((entry) => entry.type === 'synonym')
    .map((entry) => entry.title),
})

/**
 * Stored chapters of a manga, requesting the silent background refresh.
 *
 * @param manga - Manga whose chapters to load
 * @param language - Optional language filter
 * @returns The chapter state; with nothing stored yet, `refreshing` is
 * set and `catalog` lists the chapters known to exist
 */
export const loadMangaChapters = async (
  manga: Pick<MangaFullDetails, 'malId' | 'title' | 'titles'>,
  language?: string
): Promise<MangaChaptersState> => {
  const { malId } = manga
  // Fire-and-forget: the refresher never throws, the catch is a safety net.
  void mangaRefresher
    .refreshInBackground(toRefreshTarget(manga))
    .catch(() => false)
  const state = await mangaChaptersService.list(malId, language)
  if (state.chapters.length > 0) return state
  const catalog = await mangaChaptersService.listCatalog(malId).catch(() => [])
  return {
    ...state,
    refreshing: true,
    ...(catalog.length > 0 ? { catalog } : {}),
  }
}
