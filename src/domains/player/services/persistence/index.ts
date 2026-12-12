/**
 * Public exports for the persistence service unit.
 *
 * @module domains/player/services/persistence
 */
export { sanitizePrefs } from './prefs'
export {
  readPrefs,
  readQueueSnapshot,
  writePrefs,
  writeQueueSnapshot,
} from './service'
export type { QueueSnapshot } from './snapshot'
