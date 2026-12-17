/**
 * Names shared by the settings page, the boot script and the account sync.
 *
 * @module domains/settings/constants
 */

/**
 * Where each group of settings lives in the browser. The player, the lyrics
 * and the reader already read theirs from these keys.
 */
export const SETTINGS_KEYS = {
  site: 'anidev:settings',
  player: 'anidev:player:prefs',
  music: 'anidev:player:music-prefs',
  lyrics: 'anidev:player:lyrics-prefs',
  reader: 'anidev:manga:reader-prefs',
} as const

export type SettingsGroup = keyof typeof SETTINGS_KEYS

export const SETTINGS_GROUPS = Object.keys(SETTINGS_KEYS) as SettingsGroup[]

/** Account whose settings the browser holds now; absent for a visitor. */
export const OWNER_KEY = 'anidev:settings-owner'

/** Settings of the visitor, put aside while an account is signed in. */
export const VISITOR_KEY = 'anidev:settings-visitor'

/** What the account was last known to have, to tell unsent changes. */
export const SYNCED_KEY = 'anidev:settings-synced'

/** `off` when this device keeps its own settings. */
export const SYNC_MODE_KEY = 'anidev:settings-sync'

/** Look chosen by a visitor, and the style sheet built from it. */
export const APPEARANCE_KEY = 'anidev:appearance'
export const THEME_CSS_KEY = 'anidev:theme-css'

/** JSON element with the settings of the signed-in account. */
export const ACCOUNT_ELEMENT_ID = 'account-settings'
