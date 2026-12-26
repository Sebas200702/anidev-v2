/**
 * Types of the anime adaptation range mapper.
 *
 * @module domains/manga/mappers/manga-adaptation/types
 */

/** Where an adaptation starts or ends in the manga. */
export interface AdaptationPoint {
  volume: number
  /** Chapter wording as published (`Chap 87 Page 15`). */
  chapter: string
}

/** One adaptation drawn as a range over the volumes. */
export interface AdaptationRange {
  label: string
  start: AdaptationPoint
  end: AdaptationPoint
  /** Remark published under the range (`Skips Chap 0-2 to 0-8`). */
  note?: string
  /** Position and width of the bar, in percent of the covered volumes. */
  left: number
  width: number
}

/**
 * The adaptation section: parsed ranges when there are several clean pairs,
 * else the published lines as they are.
 */
export type MangaAdaptationView =
  | {
      kind: 'ranges'
      ranges: AdaptationRange[]
      volumes: number
      footnote?: string
    }
  | { kind: 'raw'; starts: string[]; ends: string[] }
