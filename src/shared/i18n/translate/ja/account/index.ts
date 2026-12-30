/**
 * Japanese texts of the `account` area: sign-in, onboarding and preferences.
 *
 * @module shared/i18n/translate/ja/account
 */
import { AUTH_JA } from './auth'
import { CATALOG_GENERAL_JA } from './catalog-general'
import { CATALOG_PLAYBACK_JA } from './catalog-playback'
import { CATALOG_READING_JA } from './catalog-reading'
import { PASSWORD_HINTS_JA } from './hints'
import { LIST_ERRORS_JA } from './list-errors'
import { ONBOARDING_JA } from './onboarding'
import { PANELS_JA } from './panels'
import { PREVIEWS_JA } from './previews'
import { SECURITY_JA } from './security'
import { THEME_JA } from './theme'

export const ACCOUNT_JA: Record<string, string> = {
  ...AUTH_JA,
  ...PASSWORD_HINTS_JA,
  ...ONBOARDING_JA,
  ...THEME_JA,
  ...PANELS_JA,
  ...SECURITY_JA,
  ...PREVIEWS_JA,
  ...CATALOG_GENERAL_JA,
  ...CATALOG_PLAYBACK_JA,
  ...CATALOG_READING_JA,
  ...LIST_ERRORS_JA,
}
