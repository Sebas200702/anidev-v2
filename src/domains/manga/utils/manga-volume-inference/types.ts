/**
 * Types of the chapter volume inference.
 *
 * @module domains/manga/utils/manga-volume-inference/types
 */

/** What the inference reads of a catalog row (Postgres numerics). */
export interface CatalogVolumeRow {
  number: string
  volume: string | null
}

/** A chapter number with its volume. */
export interface PlacedChapter {
  number: number
  volume: number
}

/** First and last whole chapter known in a volume. */
export interface VolumeSpan {
  first: number
  last: number
  /** Whole chapters listed between both. */
  listed: number
}

/** Fewest and most chapters the work has put in a complete volume. */
export interface VolumeSizes {
  min: number
  max: number
}

/** Earliest and latest chapter a limit between volumes can fall on. */
export type Range = readonly [earliest: number, latest: number]

/** Volume of a chapter number, or `null` when nothing supports one. */
export type VolumeResolver = (number: number) => number | null
