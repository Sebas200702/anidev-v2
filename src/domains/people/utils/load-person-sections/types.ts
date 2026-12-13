/**
 * Types of the person page loader.
 *
 * @module domains/people/utils/load-person-sections/types
 */
import type { PersonCredit, PersonStats, PersonVoice } from '@people/types'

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
  /** 1-based page of the active full tab. */
  page: number
  /** Works behind the picked bar or position (Overview only). */
  drill?: DrillSelection & { list: PersonCredit[] }
}

/** What the chart or the positions list drills into, and how many to list. */
export type DrillSelection =
  | { kind: 'decade'; decade: number; limit: number }
  | { kind: 'position'; position: string; limit: number }
