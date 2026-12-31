/**
 * Japanese texts of the `pages` area. Split into more files past 150 lines.
 *
 * @module shared/i18n/translate/ja/pages
 */
import { ABOUT_JA } from './about'
import { ABOUT_FEATURES_JA } from './about-features'
import { COMMON_JA } from './common'
import { CONTACT_JA } from './contact'
import { DOCS_JA } from './docs'
import { DOCS_ENDPOINTS_JA } from './docs-endpoints'
import { FAQ_JA } from './faq'
import { PRIVACY_JA } from './privacy'
import { PRIVACY_RETENTION_JA } from './privacy-retention'
import { PRIVACY_SERVICES_JA } from './privacy-services'
import { PRIVACY_SHARING_JA } from './privacy-sharing'
import { TAB_META_JA } from './tab-meta'
import { TERMS_JA } from './terms'

export const PAGES_JA: Record<string, string> = {
  ...COMMON_JA,
  ...ABOUT_JA,
  ...ABOUT_FEATURES_JA,
  ...CONTACT_JA,
  ...FAQ_JA,
  ...PRIVACY_JA,
  ...PRIVACY_SERVICES_JA,
  ...PRIVACY_SHARING_JA,
  ...PRIVACY_RETENTION_JA,
  ...TERMS_JA,
  ...DOCS_JA,
  ...DOCS_ENDPOINTS_JA,
  ...TAB_META_JA,
}
