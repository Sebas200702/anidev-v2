/**
 * German texts of the `account` area: sign-in, onboarding and preferences.
 *
 * @module shared/i18n/translate/de/account
 */
import { AUTH_DE } from './auth'
import { CATALOG_GENERAL_DE } from './catalog-general'
import { CATALOG_PLAYBACK_DE } from './catalog-playback'
import { CATALOG_READING_DE } from './catalog-reading'
import { PASSWORD_HINTS_DE } from './hints'
import { LIST_ERRORS_DE } from './list-errors'
import { ONBOARDING_DE } from './onboarding'
import { PANELS_DE } from './panels'
import { PREVIEWS_DE } from './previews'
import { SECURITY_DE } from './security'
import { THEME_DE } from './theme'

export const ACCOUNT_DE: Record<string, string> = {
  ...AUTH_DE,
  ...PASSWORD_HINTS_DE,
  ...ONBOARDING_DE,
  ...THEME_DE,
  ...PANELS_DE,
  ...SECURITY_DE,
  ...PREVIEWS_DE,
  ...CATALOG_GENERAL_DE,
  ...CATALOG_PLAYBACK_DE,
  ...CATALOG_READING_DE,
  ...LIST_ERRORS_DE,
}
