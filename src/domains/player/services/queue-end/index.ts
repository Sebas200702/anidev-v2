/**
 * @module domains/player/services/queue-end
 */
export {
  cancelPendingNext,
  clearPendingNext,
  getPendingNext,
  playPendingNext,
  schedulePendingNext,
  setPendingNext,
  type PendingNext,
  subscribePendingNext,
} from './pending'
export { findSequel, runQueueEnd } from './service'
