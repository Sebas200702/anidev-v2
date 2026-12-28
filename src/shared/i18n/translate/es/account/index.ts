/**
 * Spanish texts of the `account` area: sign-in, onboarding and preferences.
 *
 * @module shared/i18n/translate/es/account
 */
import { AUTH_ES } from './auth'
import { CATALOG_GENERAL_ES } from './catalog-general'
import { CATALOG_PLAYBACK_ES } from './catalog-playback'
import { CATALOG_READING_ES } from './catalog-reading'
import { CLIENT_A } from './client-a'
import { CLIENT_B } from './client-b'
import { PASSWORD_HINTS_ES } from './hints'
import { LIST_ERRORS_ES } from './list-errors'
import { ONBOARDING_ES } from './onboarding'
import { PANELS_ES } from './panels'
import { PREVIEWS_ES } from './previews'
import { SECURITY_ES } from './security'
import { THEME_ES } from './theme'

export const ACCOUNT_ES: Record<string, string> = {
  ...AUTH_ES,
  ...PASSWORD_HINTS_ES,
  ...ONBOARDING_ES,
  ...THEME_ES,
  ...PANELS_ES,
  ...SECURITY_ES,
  ...PREVIEWS_ES,
  ...CATALOG_GENERAL_ES,
  ...CATALOG_PLAYBACK_ES,
  ...CATALOG_READING_ES,
  ...LIST_ERRORS_ES,
}

/** Texts of this area that browser scripts or islands draw. */
export const ACCOUNT_CLIENT: string[] = [
  ...CLIENT_A,
  ...CLIENT_B,
  ...Object.keys(LIST_ERRORS_ES),
]
