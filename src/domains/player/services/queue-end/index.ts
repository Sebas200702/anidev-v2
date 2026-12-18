/**
 * @module domains/player/services/queue-end
 */
export {
  cancelPendingNext,
  getPendingNext,
  playPendingNext,
  type PendingNext,
  subscribePendingNext,
} from './pending'
export { runQueueEnd } from './service'
