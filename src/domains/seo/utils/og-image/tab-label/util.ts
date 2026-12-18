/**
 * Long tab labels: the section heading of a tab card.
 *
 * @module domains/seo/utils/og-image/tab-label
 */
import { OG_TAB_LABELS, type OgSection } from '@seo/constants/og-image'

/**
 * Label of a tab, or `undefined` for the overview (the bare entity card).
 *
 * @param section - Entity section
 * @param tab - Tab id from the page URL
 */
export const getOgTabLabel = (
  section: OgSection,
  tab?: string
): string | undefined =>
  tab !== undefined && Object.hasOwn(OG_TAB_LABELS[section], tab)
    ? OG_TAB_LABELS[section][tab]
    : undefined
