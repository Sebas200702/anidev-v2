/**
 * Result types of the AnimeTrace client.
 *
 * @module domains/search/services/image-search/animetrace-types
 */

/** Character/work prediction within a single AnimeTrace detection box. */
export type AnimeTraceCharacter = {
  work: string
  character: string
}

/** Normalized AnimeTrace bounding box detection. */
export type AnimeTraceDetection = {
  box: number[]
  notConfident: boolean
  characters: AnimeTraceCharacter[]
}

/** Result returned by `searchAnimeTrace`. */
export type AnimeTraceSearchResult = {
  detections: AnimeTraceDetection[]
  confident: boolean
  workTitles: string[]
  error?: string
}
