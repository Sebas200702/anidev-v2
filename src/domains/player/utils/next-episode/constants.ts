/**
 * Constants of the next-episode rules.
 *
 * @module domains/player/utils/next-episode/constants
 */
import { QUEUE_PAGE_SIZE } from '../queue-window/constants'

/** How many following episodes one page of the queue holds. */
export const UPCOMING_EPISODES_LIMIT = QUEUE_PAGE_SIZE

/** Episodes the episodes API returns per request (its maximum). */
export const EPISODES_API_PAGE_SIZE = 100
