/**
 * Types of the person page loader.
 *
 * @module domains/people/utils/load-person-sections/types
 */
import type { AnimeMediaItem } from '@anime/types'
import type { PersonCredit, PersonStats, PersonVoice } from '@people/types'
import type { PersonFilter } from '@people/utils/person-filter'

/** A page of a list and the size of the whole list. */
export interface PersonListPage<T> {
  list: T[]
  total: number
}

/** Secondary data of the person page; `null` / empty when a source failed. */
export interface PersonSections {
  stats: PersonStats | null
  /** Voice roles: the best known on Overview, one page on the Roles tab. */
  voices: PersonListPage<PersonVoice>
  /** Anime credits: the latest on Overview, one page on the Credits tab. */
  animeCredits: PersonListPage<PersonCredit>
  /** Manga credits; only listed on the Credits tab. */
  mangaCredits: PersonListPage<PersonCredit>
  /** Banner of the hero; absent when no anime artwork exists. */
  backdropUrl?: string
  /** Stored images; drives the Media tab and the Overview preview. */
  media: AnimeMediaItem[]
  /** 1-based page of the active full tab. */
  page: number
  /** The filtered list of the Credits / Roles tab; absent without a filter. */
  filtered?: PersonFilteredList
}

/** One page of the works behind a decade or position filter. */
export interface PersonFilteredList extends PersonListPage<PersonCredit> {
  filter: PersonFilter
}
