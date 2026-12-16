/**
 * Labels printed in the kicker of a card.
 *
 * @module domains/seo/utils/og-image/tab-label
 */
import {
  OG_SECTION_LABELS,
  OG_TAB_LABELS,
  type OgSection,
} from '@seo/constants/og-image'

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

/**
 * Uppercase kicker, e.g. `ANIME · CHARACTERS & VOICE ACTORS`.
 *
 * @param section - Entity section
 * @param tab - Tab id from the page URL
 */
export const buildOgKicker = (section: OgSection, tab?: string): string => {
  const parts = [OG_SECTION_LABELS[section], getOgTabLabel(section, tab)]
  return parts.filter(Boolean).join(' · ').toUpperCase()
}
