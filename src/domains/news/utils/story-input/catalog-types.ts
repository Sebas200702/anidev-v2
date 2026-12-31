/**
 * What our catalog holds about the main work of a story.
 *
 * @module domains/news/utils/story-input/catalog-types
 */
import type { Song } from './types'

/** Of a manga or a novel. */
export interface CatalogPrint {
  authors: string[]
  magazine: string | null
  /** Of a finished series. */
  volumes: number | null
  /** Its anime, first one first. */
  anime: { title: string; year: number | null }[]
}

export interface CatalogSeason {
  title: string
  /** `2025-04-05`; `null` without a full date. */
  from: string | null
  episodes: number | null
}

/** What our catalog holds about the main work: context, never news. */
export interface CatalogContext {
  name: string
  format: string | null
  studios: string[]
  /** `Manga`, `Light novel`, `Original`… */
  source: string | null
  sourceTitle: string | null
  genres: string[]
  themes: string[]
  demographics: string[]
  previous: CatalogSeason[]
  /** The entry not yet aired, when the catalog has it. */
  announced: CatalogSeason | null
  cast: { character: string; actor: string }[]
  staff: { role: string; name: string }[]
  print?: CatalogPrint
  /** Our stored synopsis, not yet cleaned. */
  synopsis?: string | null
  /** What it could confirm, or show to be old. */
  holds: CatalogHoldings
}

/** Structured data of the linked entry itself. */
export interface CatalogHoldings {
  status: 'upcoming' | 'airing' | 'finished'
  titles: string[]
  /** Every credited voice, as `Character: Actor`. */
  cast: string[]
  songs: Song[]
  trailerId: string | null
}
