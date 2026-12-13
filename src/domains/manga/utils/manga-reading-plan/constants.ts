/**
 * Constants of the reading plan.
 *
 * @module domains/manga/utils/manga-reading-plan/constants
 */
import { PROGRESS_STORAGE_PREFIX } from '@player/engines/manga/constants'

/** Prefix of every saved-progress key (`<prefix>:<source>:<manga>:<chapter>`). */
export const PROGRESS_KEY_PREFIX = `${PROGRESS_STORAGE_PREFIX}:`

/** Chapters the "Add to queue" action queues after the starting one. */
export const QUEUE_CHAPTER_LIMIT = 20
