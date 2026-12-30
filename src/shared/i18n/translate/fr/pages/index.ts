/**
 * French texts of the `pages` area. Split into more files past 150 lines.
 *
 * @module shared/i18n/translate/fr/pages
 */
import { ABOUT_FR } from './about'
import { ABOUT_FEATURES_FR } from './about-features'
import { COMMON_FR } from './common'
import { CONTACT_FR } from './contact'
import { DOCS_FR } from './docs'
import { DOCS_ENDPOINTS_FR } from './docs-endpoints'
import { FAQ_FR } from './faq'
import { PRIVACY_FR } from './privacy'
import { PRIVACY_RETENTION_FR } from './privacy-retention'
import { PRIVACY_SERVICES_FR } from './privacy-services'
import { PRIVACY_SHARING_FR } from './privacy-sharing'
import { TAB_META_FR } from './tab-meta'
import { TERMS_FR } from './terms'

export const PAGES_FR: Record<string, string> = {
  ...COMMON_FR,
  ...ABOUT_FR,
  ...ABOUT_FEATURES_FR,
  ...CONTACT_FR,
  ...FAQ_FR,
  ...PRIVACY_FR,
  ...PRIVACY_SERVICES_FR,
  ...PRIVACY_SHARING_FR,
  ...PRIVACY_RETENTION_FR,
  ...TERMS_FR,
  ...DOCS_FR,
  ...DOCS_ENDPOINTS_FR,
  ...TAB_META_FR,
}
