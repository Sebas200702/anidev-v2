/**
 * Public exports for the prefs-sections util unit.
 *
 * @module domains/player/utils/prefs-sections
 */
export { PREFS_SECTIONS, SHORTCUT_GROUPS } from './constants'
export type { PrefsSection, PrefsSectionId, ShortcutRow } from './constants'
export { formatKey, getRowKeys, resetSection } from './util'
