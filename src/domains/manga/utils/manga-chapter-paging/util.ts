/**
 * Pure page links of the chapter list.
 *
 * @module domains/manga/utils/manga-chapter-paging/util
 */
import { CHAPTER_PAGE_PARAM } from './constants'

/** Reads the page query value; anything but a positive integer is `undefined`. */
export const parseChapterPage = (
  value: string | null | undefined
): number | undefined => {
  const page = Number(value)
  return Number.isInteger(page) && page >= 1 ? page : undefined
}

/**
 * Link of every page (index 0 = page 1) under `basePath`, keeping the
 * language and the order. Newest-first omits the param of page 1;
 * oldest-first opens on the last page, so it always names it. Ends on
 * `#chapters`.
 */
export const buildChapterPageHrefs = (
  basePath: string,
  pageCount: number,
  language?: string,
  order: 'newest' | 'oldest' = 'newest'
): string[] =>
  Array.from({ length: pageCount }, (_, index) => {
    const query = new URLSearchParams()
    if (language) query.set('lang', language)
    if (order === 'oldest') query.set('order', order)
    if (index > 0 || order === 'oldest') {
      query.set(CHAPTER_PAGE_PARAM, String(index + 1))
    }
    const search = query.size > 0 ? `?${query}` : ''
    return `${basePath}${search}#chapters`
  })
