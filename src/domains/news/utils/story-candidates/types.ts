/**
 * @module domains/news/utils/story-candidates/types
 */

/** An entry the scraper found by its title and could not tell apart. */
export interface CandidateRef {
  type: 'anime' | 'manga'
  id: number
}

/** One our catalog may show. */
export interface Candidate extends CandidateRef {
  title: string
  /** Every name of it: English, native, synonyms. */
  titles?: string[]
  /** `TV`, `Movie`, `Manga`, `Light Novel`… */
  format: string | null
  /** `2026-01-07`. */
  start: string | null
  isUpcoming: boolean
}

/** Two of them of one franchise, by a relation or a shared creator. */
export type Kinship = [CandidateRef, CandidateRef]

export type Choice =
  | { entry: CandidateRef }
  /** Why nothing is linked, for the editor. */
  | { unclear: string }
  | null
