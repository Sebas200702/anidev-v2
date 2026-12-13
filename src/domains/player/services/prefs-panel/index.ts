/**
 * Public exports for the preferences panel service unit.
 *
 * @module domains/player/services/prefs-panel
 */
export { OPEN_PREFS_EVENT } from './constants'
export {
  closePrefsPanel,
  openPrefsPanel,
  prefsPanelStore,
  selectPrefsSection,
  usePrefsPanel,
} from './store'
export type { PrefsPanelState } from './store'
