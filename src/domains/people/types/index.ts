/**
 * Types of the people domain, inferred from its Zod schemas.
 *
 * @module domains/people/types
 */
import type { z } from 'zod'
import type {
  CAST_ROLES,
  CHARACTER_SEARCH_ROLES,
  PEOPLE_MEDIA,
  PEOPLE_SEARCH_SORTS,
  PERSON_SEARCH_KINDS,
} from '@people/constants'
import type {
  characterAppearanceSchema,
  characterCardSchema,
  characterProfileSchema,
} from '@people/schemas/character-schema'
import type {
  personCardSchema,
  personCreditSchema,
  personProfileSchema,
  personVoiceSchema,
} from '@people/schemas/person-schema'
import type { peopleSearchQuerySchema } from '@people/schemas/people-common-schema'
import type {
  characterSearchQuerySchema,
  personSearchQuerySchema,
} from '@people/schemas/people-search-schema'

export type CastRole = (typeof CAST_ROLES)[number]
export type PeopleMedium = (typeof PEOPLE_MEDIA)[number]
export type PeopleSearchQuery = z.infer<typeof peopleSearchQuerySchema>
export type PeoplePage = { page: number; limit: number }

export type PeopleSearchSort = (typeof PEOPLE_SEARCH_SORTS)[number]
export type CharacterSearchRole = (typeof CHARACTER_SEARCH_ROLES)[number]
export type PersonSearchKind = (typeof PERSON_SEARCH_KINDS)[number]
/** Character search: optional `query` (browse) plus filters and sort. */
export type CharacterSearchQuery = z.infer<typeof characterSearchQuerySchema>
/** Staff search: optional `query` (browse) plus filters and sort. */
export type PersonSearchQuery = z.infer<typeof personSearchQuerySchema>
/** What narrows the character list and its total (no paging, no order). */
export type CharacterSearchFilters = Pick<
  CharacterSearchQuery,
  'query' | 'role' | 'language'
>
/** What narrows the staff list and its total (no paging, no order). */
export type PersonSearchFilters = Pick<
  PersonSearchQuery,
  'query' | 'kind' | 'language' | 'decade'
>

export type CharacterCard = z.infer<typeof characterCardSchema>
export type CharacterProfile = z.infer<typeof characterProfileSchema>
export type CharacterAppearance = z.infer<typeof characterAppearanceSchema>

export type PersonCard = z.infer<typeof personCardSchema>
export type PersonProfile = z.infer<typeof personProfileSchema>
export type PersonVoice = z.infer<typeof personVoiceSchema>
export type PersonCredit = z.infer<typeof personCreditSchema>
/** Anime of a person per decade (`decade` is its first year: 2010). */
export type PersonDecade = { decade: number; count: number }
/** Aggregates behind a person page, from the catalog. */
export type PersonStats = {
  /** Distinct anime where the voiced characters appear. */
  voicedAnime: number
  animeByDecade: PersonDecade[]
  positions: { name: string; count: number }[]
  languages: { language: string; count: number }[]
  alternativeNames: string[]
}
/** Works a character appears in, per medium. */
export type AppearanceCounts = Record<PeopleMedium, number>
export type * from './rows'
