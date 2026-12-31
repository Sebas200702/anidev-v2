/**
 * What the chapter list of a manga page request shows: language, chapters,
 * list page and order.
 *
 * @module domains/manga/utils/manga-chapter-state/util
 */
import type { MangaFullDetails } from '@manga/types'
import {
  CHAPTER_PAGE_PARAM,
  parseChapterPage,
} from '@manga/utils/manga-chapter-paging'
import {
  parseLanguagePreference,
  pickRequestedLanguage,
} from '@manga/utils/manga-language-preference'
import { loadMangaChapters } from '@manga/utils/resolve-manga-page'

/**
 * Reads the chapter choices of the request and loads the chapters of `manga`
 * (none without one).
 */
export const loadMangaChapterState = async (
  manga: Pick<MangaFullDetails, 'malId' | 'title' | 'titles'> | undefined,
  searchParams: URLSearchParams,
  cookieLanguage: string | undefined
) => {
  const lang = searchParams.get('lang')
  const language = parseLanguagePreference(lang)
  const requestedLanguage = pickRequestedLanguage(lang, cookieLanguage)
  return {
    language,
    chapters: manga
      ? await loadMangaChapters(manga, requestedLanguage)
      : undefined,
    chapterPage: parseChapterPage(searchParams.get(CHAPTER_PAGE_PARAM)),
    chapterOrder:
      searchParams.get('order') === 'oldest'
        ? ('oldest' as const)
        : ('newest' as const),
  }
}
