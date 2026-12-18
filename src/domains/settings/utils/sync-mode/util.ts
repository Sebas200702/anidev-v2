/**
 * The account sync switch of the Data page.
 *
 * @module domains/settings/utils/sync-mode/util
 * @remarks
 * Sync is on until the person turns it off, so a signed-in visitor who never
 * opened the Data page syncs by default. Only the explicit `off` stops it;
 * it governs settings and watch/read progress alike.
 */
import { SYNC_MODE_KEY } from '@settings/constants'

/** `false` only when the person chose "off"; unreadable storage counts as on. */
export const isAccountSyncOn = (): boolean => {
  try {
    return localStorage.getItem(SYNC_MODE_KEY) !== 'off'
  } catch {
    return true
  }
}
