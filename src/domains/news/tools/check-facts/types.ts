/**
 * @module domains/news/tools/check-facts/types
 */

export const RELATIONS = [
  'director',
  'series_composition',
  'character_design',
  'studio',
  'author',
  'voice',
  'premiere',
  'episodes',
  'season',
  'source',
  'magazine',
  'born',
  'died',
  'worked_on',
] as const
export type Relation = (typeof RELATIONS)[number]

export interface Fact {
  relation: Relation
  value: string
}

export interface FactSubject {
  type: 'anime' | 'manga' | 'staff' | 'character'
  id: number
}

/** What the catalog holds of one entry, ready to compare. */
export interface EntryFacts {
  type: FactSubject['type']
  /** Every holder of each relation that is a name. */
  names: Partial<Record<Relation, string[]>>
  premiere: string | null
  episodes: number | null
  season: string | null
  born: string | null
  died: string | null
  /** Japanese voices of each character. */
  voices: { character: string; actors: string[] }[]
  /** Titles a person is credited on. */
  works: string[]
  /** `false` while the entry is still to air. */
  isAired: boolean
}

export interface Verdict {
  verdict: 'confirmed' | 'contradicted' | 'unknown'
  /** The catalog's value, only when it contradicts. */
  catalog: string | null
}
