/**
 * Italian texts of the `pages` area. Split into more files past 150 lines.
 *
 * @module shared/i18n/translate/it/pages
 */
import { ABOUT_IT } from './about'
import { ABOUT_FEATURES_IT } from './about-features'
import { COMMON_IT } from './common'
import { CONTACT_IT } from './contact'
import { DOCS_IT } from './docs'
import { DOCS_ENDPOINTS_IT } from './docs-endpoints'
import { FAQ_IT } from './faq'
import { PRIVACY_IT } from './privacy'
import { PRIVACY_RETENTION_IT } from './privacy-retention'
import { PRIVACY_SERVICES_IT } from './privacy-services'
import { PRIVACY_SHARING_IT } from './privacy-sharing'
import { TAB_META_IT } from './tab-meta'
import { TERMS_IT } from './terms'

export const PAGES_IT: Record<string, string> = {
  ...COMMON_IT,
  ...ABOUT_IT,
  ...ABOUT_FEATURES_IT,
  ...CONTACT_IT,
  ...FAQ_IT,
  ...PRIVACY_IT,
  ...PRIVACY_SERVICES_IT,
  ...PRIVACY_SHARING_IT,
  ...PRIVACY_RETENTION_IT,
  ...TERMS_IT,
  ...DOCS_IT,
  ...DOCS_ENDPOINTS_IT,
  ...TAB_META_IT,
}
