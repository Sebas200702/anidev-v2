/**
 * Portuguese texts of the `account` area: sign-in, onboarding and preferences.
 *
 * @module shared/i18n/translate/pt/account
 */
import { AUTH_PT } from './auth'
import { CATALOG_GENERAL_PT } from './catalog-general'
import { CATALOG_PLAYBACK_PT } from './catalog-playback'
import { CATALOG_READING_PT } from './catalog-reading'
import { PASSWORD_HINTS_PT } from './hints'
import { LIST_ERRORS_PT } from './list-errors'
import { ONBOARDING_PT } from './onboarding'
import { PANELS_PT } from './panels'
import { PREVIEWS_PT } from './previews'
import { SECURITY_PT } from './security'
import { THEME_PT } from './theme'

export const ACCOUNT_PT: Record<string, string> = {
  ...AUTH_PT,
  ...PASSWORD_HINTS_PT,
  ...ONBOARDING_PT,
  ...THEME_PT,
  ...PANELS_PT,
  ...SECURITY_PT,
  ...PREVIEWS_PT,
  ...CATALOG_GENERAL_PT,
  ...CATALOG_PLAYBACK_PT,
  ...CATALOG_READING_PT,
  ...LIST_ERRORS_PT,
}
