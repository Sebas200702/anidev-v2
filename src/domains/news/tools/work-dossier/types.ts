/**
 * @module domains/news/tools/work-dossier/types
 */

export interface WorkRef {
  type: 'anime' | 'manga'
  id: number
}

/** What the entry itself says beside its catalog context. */
export interface OwnFacts {
  titles: string[]
  status: string | null
  from: string | null
  to: string | null
  episodes: number | null
  volumes: number | null
  chapters: number | null
  studios: string[]
}

export interface WorkDossier extends OwnFacts {
  title: string
  format: string | null
  magazine: string | null
  source: string | null
  authors: string[]
  staff: string[]
  cast: string[]
  seasons: string[]
  upcoming: string | null
  songs: string[]
  adaptations: string[]
  premise: string | null
}
