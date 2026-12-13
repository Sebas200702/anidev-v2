/**
 * Props contract of the character page composer.
 *
 * @module domains/people/components/character-details/types
 */
import type { CHARACTER_PAGE_TABS } from '@people/constants'
import type { CharacterProfile } from '@people/types'
import type { CharacterSections } from '@people/utils/load-character-sections'

/** One tab of the character page. */
export type CharacterPageTab = (typeof CHARACTER_PAGE_TABS)[number]

/**
 * Everything the character page renders.
 *
 * @remarks Named slot: `actions` (hero action row).
 */
export interface CharacterDetailsProps {
  tab: CharacterPageTab
  profile: CharacterProfile
  sections: CharacterSections
}
