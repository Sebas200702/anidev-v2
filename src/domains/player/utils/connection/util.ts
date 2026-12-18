/**
 * Kind of connection, where the browser tells it (Chromium on phones).
 *
 * @module domains/player/utils/connection/util
 */

/** Whether the device is known to be on mobile data. */
export const isOnMobileData = (): boolean =>
  typeof navigator !== 'undefined' &&
  (navigator as Navigator & { connection?: { type?: string } }).connection
    ?.type === 'cellular'
