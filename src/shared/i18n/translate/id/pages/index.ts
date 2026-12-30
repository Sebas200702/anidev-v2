/**
 * Indonesian texts of the `pages` area. Split into more files past 150 lines.
 *
 * @module shared/i18n/translate/id/pages
 */
import { ABOUT_ID } from './about'
import { ABOUT_FEATURES_ID } from './about-features'
import { COMMON_ID } from './common'
import { CONTACT_ID } from './contact'
import { DOCS_ID } from './docs'
import { DOCS_ENDPOINTS_ID } from './docs-endpoints'
import { FAQ_ID } from './faq'
import { PRIVACY_ID } from './privacy'
import { PRIVACY_RETENTION_ID } from './privacy-retention'
import { PRIVACY_SERVICES_ID } from './privacy-services'
import { PRIVACY_SHARING_ID } from './privacy-sharing'
import { TAB_META_ID } from './tab-meta'
import { TERMS_ID } from './terms'

export const PAGES_ID: Record<string, string> = {
  ...COMMON_ID,
  ...ABOUT_ID,
  ...ABOUT_FEATURES_ID,
  ...CONTACT_ID,
  ...FAQ_ID,
  ...PRIVACY_ID,
  ...PRIVACY_SERVICES_ID,
  ...PRIVACY_SHARING_ID,
  ...PRIVACY_RETENTION_ID,
  ...TERMS_ID,
  ...DOCS_ID,
  ...DOCS_ENDPOINTS_ID,
  ...TAB_META_ID,
}
