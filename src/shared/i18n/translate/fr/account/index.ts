/**
 * French texts of the `account` area: sign-in, onboarding and preferences.
 *
 * @module shared/i18n/translate/fr/account
 */
import { AUTH_FR } from './auth'
import { CATALOG_GENERAL_FR } from './catalog-general'
import { CATALOG_PLAYBACK_FR } from './catalog-playback'
import { CATALOG_READING_FR } from './catalog-reading'
import { PASSWORD_HINTS_FR } from './hints'
import { LIST_ERRORS_FR } from './list-errors'
import { ONBOARDING_FR } from './onboarding'
import { PANELS_FR } from './panels'
import { PREVIEWS_FR } from './previews'
import { SECURITY_FR } from './security'
import { THEME_FR } from './theme'

export const ACCOUNT_FR: Record<string, string> = {
  ...AUTH_FR,
  ...PASSWORD_HINTS_FR,
  ...ONBOARDING_FR,
  ...THEME_FR,
  ...PANELS_FR,
  ...SECURITY_FR,
  ...PREVIEWS_FR,
  ...CATALOG_GENERAL_FR,
  ...CATALOG_PLAYBACK_FR,
  ...CATALOG_READING_FR,
  ...LIST_ERRORS_FR,
}
