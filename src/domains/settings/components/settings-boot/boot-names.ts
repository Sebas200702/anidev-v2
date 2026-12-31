/**
 * Values the boot scripts receive through `define:vars`.
 *
 * @module domains/settings/components/settings-boot/boot-names
 * @remarks
 * Shared by the `.astro` components and by the CSP hash test, which rebuilds
 * the rendered script bodies from these exact objects. Changing a value here
 * changes the inline script bytes, so the hash in
 * `@config/csp-script-hashes` must change with it.
 */
import {
  ACCOUNT_ELEMENT_ID,
  OWNER_KEY,
  SETTINGS_KEYS,
  SYNC_MODE_KEY,
  SYNCED_KEY,
  THEME_CSS_KEY,
  VISITOR_KEY,
} from '@settings/constants'
import { LANGUAGE_TAGS } from '@settings/utils/languages'
import {
  HOME_SECTION_KEYS,
  PREVIOUS_HOME_SECTION_KEYS,
} from '@utils/home-sections'
import { LOCALES } from '@shared/i18n/locales'

/** `names` of `display-marks.astro`. */
export const DISPLAY_MARKS_NAMES = {
  languages: LANGUAGE_TAGS,
  fallbacks: ['en', 'es', 'ja', 'ask'],
  playerKey: SETTINGS_KEYS.player,
}

/** `names` of `language-marks.astro`. */
export const LANGUAGE_MARKS_NAMES = {
  locales: LOCALES.map(({ tag, prefix }) => ({ tag, prefix })),
  siteKey: SETTINGS_KEYS.site,
  playerKey: SETTINGS_KEYS.player,
}

/** `names` of `discover-marks.astro`. */
export const DISCOVER_MARKS_NAMES = {
  homeKeys: HOME_SECTION_KEYS,
  previousHomeKeys: PREVIOUS_HOME_SECTION_KEYS,
  style: 'home-prefs',
}

/** `names` of the main script in `settings-boot.astro`. */
export const SETTINGS_BOOT_NAMES = {
  keys: SETTINGS_KEYS,
  owner: OWNER_KEY,
  visitor: VISITOR_KEY,
  synced: SYNCED_KEY,
  mode: SYNC_MODE_KEY,
  css: THEME_CSS_KEY,
  element: ACCOUNT_ELEMENT_ID,
}
