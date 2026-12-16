/**
 * Public exports for the reading plan unit.
 *
 * @module domains/manga/utils/manga-reading-plan
 */
export { PROGRESS_KEY_PREFIX, QUEUE_CHAPTER_LIMIT } from './constants'
export { readProgress } from './storage'
export {
  collectProgress,
  getFollowingChapters,
  pickFirstChapter,
  pickStartChapter,
} from './util'
export type { StartChoice } from './util'
