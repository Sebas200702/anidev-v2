/**
 * Public exports for the read-state unit.
 *
 * @module domains/manga/utils/manga-read-state
 */
export { READ_POLL_INTERVAL_MS, READ_TIMEOUT_MS } from './constants'
export { awaitChapters, resolveReadState } from './util'
export type {
  AwaitChaptersOptions,
  AwaitedChapters,
  ReadChapter,
  ReadState,
} from './types'
