/**
 * @module domains/news/utils/support/types
 */

/** A paragraph of a page as `S1P2`, or a line of the catalog as `C1`. */
export interface Place {
  id: string
  text: string
  /** The day its page was published, which gives a bare day its year. */
  date?: string
}

/** Why no reader's word is enough for a sentence to publish itself. */
export type Fault =
  /** A name, number, date or event that stands in no place. */
  | 'absent'
  /** Somebody is given what no one line gives that very person. */
  | 'person'
  /** The date belongs to something else. */
  | 'date'
  /** The page says the contrary. */
  | 'denied'
  /** The page only plans it, or has it from somebody. */
  | 'hedge'
  /** Death, health, crime or private life. */
  | 'grave'
  /** Time counted from today, or somebody's own words. */
  | 'time'

/** One clause: who, what and when. */
export interface Clause {
  text: string
  names: string[]
  /** Families of jobs, and the acts that say who does what. */
  acts: string[]
  dates: string[]
  /** What else it says. */
  content: string[]
  isCarried?: boolean
}
