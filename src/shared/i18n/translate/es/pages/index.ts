/**
 * Spanish texts of the `pages` area. Split into more files past 150 lines.
 *
 * @module shared/i18n/translate/es/pages
 */
import { ABOUT_ES } from './about'
import { ABOUT_FEATURES_ES } from './about-features'
import { COMMON_ES } from './common'
import { CONTACT_ES } from './contact'
import { DOCS_ES } from './docs'
import { DOCS_ENDPOINTS_ES } from './docs-endpoints'
import { FAQ_ES } from './faq'
import { PRIVACY_ES } from './privacy'
import { PRIVACY_RETENTION_ES } from './privacy-retention'
import { PRIVACY_SERVICES_ES } from './privacy-services'
import { PRIVACY_SHARING_ES } from './privacy-sharing'
import { TAB_META_ES } from './tab-meta'
import { TERMS_ES } from './terms'

export const PAGES_ES: Record<string, string> = {
  ...COMMON_ES,
  ...ABOUT_ES,
  ...ABOUT_FEATURES_ES,
  ...CONTACT_ES,
  ...FAQ_ES,
  ...PRIVACY_ES,
  ...PRIVACY_SERVICES_ES,
  ...PRIVACY_SHARING_ES,
  ...PRIVACY_RETENTION_ES,
  ...TERMS_ES,
  ...DOCS_ES,
  ...DOCS_ENDPOINTS_ES,
  ...TAB_META_ES,
}

/** Texts of this area that browser scripts or islands draw. */
export const PAGES_CLIENT: string[] = [
  'Send request',
  'Sending...',
  'Fill in {names} first.',
  'No response',
  'Response body',
  'Copied',
  'Could not copy',
  'Rate limited. Try again in {seconds}s.',
  'Rate limited. Wait a moment and try again.',
  'Network error: the request did not reach the server.',
]
