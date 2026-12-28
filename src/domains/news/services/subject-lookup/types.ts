/**
 * @module domains/news/services/subject-lookup/types
 */

export interface SubjectQuery {
  /** The whole name of a person, or the whole title of a work. */
  name: string
  /** `work` is an anime or a manga; without a kind, people and works. */
  kind?: 'person' | 'anime' | 'manga' | 'work'
  /** What the sources say that can back the name. */
  hints?: {
    /** Other titles of the same work. */
    names?: string[]
    /** `2026-12-21`. */
    died?: string | null
    /** Age at death. */
    age?: number | null
    /** Titles the person is known for, or the work of a character. */
    knownFor?: string[]
  }
}

export interface SubjectMatch {
  type: 'anime' | 'manga' | 'staff'
  id: number
  name: string
  /** Of birth for a person, of first release for a work. */
  year: number | null
  /** `sure`: enough to link without a person. A work is never sure. */
  match: 'sure' | 'possible'
}

/** Asked for by itself: without a kind no character is looked up. */
export type CharacterQuery = Omit<SubjectQuery, 'kind'> & { kind: 'character' }

export type CharacterMatch = Omit<SubjectMatch, 'type'> & { type: 'character' }
