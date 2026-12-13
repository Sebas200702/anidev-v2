/**
 * Public exports of the paginated auto-queue rule unit.
 *
 * @module domains/player/utils/queue-window
 */
export { QUEUE_LOW_WATER, QUEUE_PAGE_SIZE } from './constants'
export { countAutoUpcoming, isTopUpDue } from './auto-upcoming'
export {
  getQueueRemaining,
  getQueueRemainingVersion,
  setQueueRemaining,
  subscribeQueueRemaining,
} from './remaining'
