/**
 * Types of the studio and magazine page mappers.
 *
 * @module domains/producer/mappers/producer-page/types
 */

/** A producer's titles split by the entity they name. */
export interface ProducerNames {
  /** Anime company names, `Default` first. */
  company: string[]
  /** Magazine names, `Default` first. */
  magazine: string[]
  /**
   * The id is shared by an anime company and a magazine, so producer-level
   * facts (`about`, `established`, logo) may belong to the other namesake.
   */
  isAmbiguous: boolean
}

/** Anime released in one year. */
export type YearCount = {
  year: number
  count: number
}

/** Magazine series per publication status. */
export type StatusCount = {
  /** Raw `manga.status` (`currently_publishing`, `finished`, …). */
  status: string | null
  series: number
}

/** The four publication states drawn in the status bar, in display order. */
export type MagazineStatusKey =
  | 'finished'
  | 'publishing'
  | 'on-hiatus'
  | 'discontinued'

/** One segment of the publication status bar. */
export interface StatusSegment {
  key: MagazineStatusKey
  label: string
  count: number
}
