/**
 * Props contract of the person page composer.
 *
 * @module domains/people/components/person-details/types
 */
import type { PERSON_PAGE_TABS } from '@people/constants'
import type { PersonProfile } from '@people/types'
import type { ResolvedLinks } from '@utils/rich-text'
import type { PersonSections } from '@people/utils/load-person-sections'

/** One tab of the person page. */
export type PersonPageTab = (typeof PERSON_PAGE_TABS)[number]

/**
 * Everything the person page renders.
 *
 * @remarks Named slot: `actions` (hero action row).
 */
export interface PersonDetailsProps {
  tab: PersonPageTab
  profile: PersonProfile
  sections: PersonSections
  /** AniDev pages of the catalog links of the biography, resolved by the page. */
  descriptionLinks?: ResolvedLinks
  /** Some shown facts come from TMDB, which must be credited. */
  isTmdbSourced?: boolean
}
