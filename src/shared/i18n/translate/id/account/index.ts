/**
 * Indonesian texts of the `account` area: sign-in, onboarding and preferences.
 *
 * @module shared/i18n/translate/id/account
 */
import { AUTH_ID } from './auth'
import { CATALOG_GENERAL_ID } from './catalog-general'
import { CATALOG_PLAYBACK_ID } from './catalog-playback'
import { CATALOG_READING_ID } from './catalog-reading'
import { PASSWORD_HINTS_ID } from './hints'
import { LIST_ERRORS_ID } from './list-errors'
import { ONBOARDING_ID } from './onboarding'
import { PANELS_ID } from './panels'
import { PREVIEWS_ID } from './previews'
import { SECURITY_ID } from './security'
import { THEME_ID } from './theme'

export const ACCOUNT_ID: Record<string, string> = {
  ...AUTH_ID,
  ...PASSWORD_HINTS_ID,
  ...ONBOARDING_ID,
  ...THEME_ID,
  ...PANELS_ID,
  ...SECURITY_ID,
  ...PREVIEWS_ID,
  ...CATALOG_GENERAL_ID,
  ...CATALOG_PLAYBACK_ID,
  ...CATALOG_READING_ID,
  ...LIST_ERRORS_ID,
}
