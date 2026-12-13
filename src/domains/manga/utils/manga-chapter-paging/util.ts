/**
 * Pure paging of the (newest first) chapter list.
 *
 * @module domains/manga/utils/manga-chapter-paging/util
 */
import { CHAPTER_PAGE_PARAM, CHAPTER_PAGE_SIZE } from './constants'

/** One page of items plus where it sits in the whole list. */
export interface ChapterPage<T> {
  items: T[]
  /** 1-based, clamped to the existing pages. */
  page: number
  pageCount: number
  total: number
}

/** Slices `chapters` into {@link CHAPTER_PAGE_SIZE}-sized pages. */
export const paginateChapters = <T>(
  chapters: readonly T[],
  requestedPage: number,
  pageSize: number = CHAPTER_PAGE_SIZE
): ChapterPage<T> => {
  const total = chapters.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(Math.max(1, requestedPage), pageCount)
  const start = (page - 1) * pageSize
  return {
    items: chapters.slice(start, start + pageSize),
    page,
    pageCount,
    total,
  }
}

/** Reads the page query value; anything but a positive integer is page 1. */
export const parseChapterPage = (value: string | null | undefined): number => {
  const page = Number(value)
  return Number.isInteger(page) && page >= 1 ? page : 1
}

/**
 * Link of every page (index 0 = page 1) under `basePath`, keeping the
 * language; page 1 omits the page param. Always ends on `#chapters`.
 */
export const buildChapterPageHrefs = (
  basePath: string,
  pageCount: number,
  language?: string
): string[] =>
  Array.from({ length: pageCount }, (_, index) => {
    const query = new URLSearchParams()
    if (language) query.set('lang', language)
    if (index > 0) query.set(CHAPTER_PAGE_PARAM, String(index + 1))
    const search = query.size > 0 ? `?${query}` : ''
    return `${basePath}${search}#chapters`
  })
