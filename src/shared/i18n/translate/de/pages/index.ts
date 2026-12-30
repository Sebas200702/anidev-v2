/**
 * German texts of the `pages` area. Split into more files past 150 lines.
 *
 * @module shared/i18n/translate/de/pages
 */
import { ABOUT_DE } from './about'
import { ABOUT_FEATURES_DE } from './about-features'
import { COMMON_DE } from './common'
import { CONTACT_DE } from './contact'
import { DOCS_DE } from './docs'
import { DOCS_ENDPOINTS_DE } from './docs-endpoints'
import { FAQ_DE } from './faq'
import { PRIVACY_DE } from './privacy'
import { PRIVACY_RETENTION_DE } from './privacy-retention'
import { PRIVACY_SERVICES_DE } from './privacy-services'
import { PRIVACY_SHARING_DE } from './privacy-sharing'
import { TAB_META_DE } from './tab-meta'
import { TERMS_DE } from './terms'

export const PAGES_DE: Record<string, string> = {
  ...COMMON_DE,
  ...ABOUT_DE,
  ...ABOUT_FEATURES_DE,
  ...CONTACT_DE,
  ...FAQ_DE,
  ...PRIVACY_DE,
  ...PRIVACY_SERVICES_DE,
  ...PRIVACY_SHARING_DE,
  ...PRIVACY_RETENTION_DE,
  ...TERMS_DE,
  ...DOCS_DE,
  ...DOCS_ENDPOINTS_DE,
  ...TAB_META_DE,
}
