/**
 * Public exports for the chapter paging unit.
 *
 * @module domains/manga/utils/manga-chapter-paging
 */
export { CHAPTER_PAGE_PARAM, CHAPTER_PAGE_SIZE } from './constants'
export {
  buildChapterPageHrefs,
  paginateChapters,
  parseChapterPage,
} from './util'
export type { ChapterPage } from './util'
