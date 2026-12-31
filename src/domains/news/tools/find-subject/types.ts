/**
 * @module domains/news/tools/find-subject/types
 */

export interface FindSubjectInput {
  /** The whole name or title. */
  name: string
  kind?: 'work' | 'person' | 'character'
  /** A year, a birth date or the title of a known work. */
  hints?: string[]
}

export interface FoundSubject {
  type: 'anime' | 'manga' | 'staff' | 'character'
  id: number
  name: string
  /** Of birth for a person, of first release for a work. */
  year: number | null
  /** `sure`: the only one of that name, and a second fact backs it. */
  match: 'sure' | 'possible'
}
