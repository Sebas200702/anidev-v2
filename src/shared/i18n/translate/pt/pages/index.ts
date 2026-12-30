/**
 * Brazilian Portuguese texts of the `pages` area. Split into more files past 150 lines.
 *
 * @module shared/i18n/translate/pt/pages
 */
import { ABOUT_PT } from './about'
import { ABOUT_FEATURES_PT } from './about-features'
import { COMMON_PT } from './common'
import { CONTACT_PT } from './contact'
import { DOCS_PT } from './docs'
import { DOCS_ENDPOINTS_PT } from './docs-endpoints'
import { FAQ_PT } from './faq'
import { PRIVACY_PT } from './privacy'
import { PRIVACY_RETENTION_PT } from './privacy-retention'
import { PRIVACY_SERVICES_PT } from './privacy-services'
import { PRIVACY_SHARING_PT } from './privacy-sharing'
import { TAB_META_PT } from './tab-meta'
import { TERMS_PT } from './terms'

export const PAGES_PT: Record<string, string> = {
  ...COMMON_PT,
  ...ABOUT_PT,
  ...ABOUT_FEATURES_PT,
  ...CONTACT_PT,
  ...FAQ_PT,
  ...PRIVACY_PT,
  ...PRIVACY_SERVICES_PT,
  ...PRIVACY_SHARING_PT,
  ...PRIVACY_RETENTION_PT,
  ...TERMS_PT,
  ...DOCS_PT,
  ...DOCS_ENDPOINTS_PT,
  ...TAB_META_PT,
}
