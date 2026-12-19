/**
 * Public exports for the persistence service unit.
 *
 * @module domains/player/services/persistence
 */
export { sanitizePrefs } from './prefs'
export {
  isRememberingTitles,
  migrateLegacyNormalize,
  readPrefs,
  readQueueSnapshot,
  writePrefs,
  writeQueueSnapshot,
} from './service'
export { createSnapshot } from './snapshot'
export type { QueueSnapshot } from './snapshot'
export {
  fetchAccountQueue,
  flushAccountQueue,
  scheduleAccountQueueSave,
} from './account-queue'
export * from './audio-prefs'
