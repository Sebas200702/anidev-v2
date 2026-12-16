/**
 * Content of the Privacy page.
 *
 * @module shared/content/privacy
 */
import type { ContentSection } from '@components/prose'
import { PRIVACY_COLLECT_SECTIONS } from './privacy-collect'
import { PRIVACY_USE_SECTIONS } from './privacy-use'

export const PRIVACY_SECTIONS: readonly ContentSection[] = [
  ...PRIVACY_COLLECT_SECTIONS,
  ...PRIVACY_USE_SECTIONS,
]
