/**
 * Italian texts of the `account` area: sign-in, onboarding and preferences.
 *
 * @module shared/i18n/translate/it/account
 */
import { AUTH_IT } from './auth'
import { CATALOG_GENERAL_IT } from './catalog-general'
import { CATALOG_PLAYBACK_IT } from './catalog-playback'
import { CATALOG_READING_IT } from './catalog-reading'
import { PASSWORD_HINTS_IT } from './hints'
import { LIST_ERRORS_IT } from './list-errors'
import { ONBOARDING_IT } from './onboarding'
import { PANELS_IT } from './panels'
import { PREVIEWS_IT } from './previews'
import { SECURITY_IT } from './security'
import { THEME_IT } from './theme'

export const ACCOUNT_IT: Record<string, string> = {
  ...AUTH_IT,
  ...PASSWORD_HINTS_IT,
  ...ONBOARDING_IT,
  ...THEME_IT,
  ...PANELS_IT,
  ...SECURITY_IT,
  ...PREVIEWS_IT,
  ...CATALOG_GENERAL_IT,
  ...CATALOG_PLAYBACK_IT,
  ...CATALOG_READING_IT,
  ...LIST_ERRORS_IT,
}
