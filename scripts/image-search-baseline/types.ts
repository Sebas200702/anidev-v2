/** Types of the image search baseline (S13-S17 measurement). */

/** One entry of the evaluation set `sample.json`. */
export interface SampleItem {
  i: number
  kind: string
  /** Expected anime `mal_id`. */
  truth: number
  file: string
}

/** Resolving layer of a row; `none` when no result came back. */
export type RowLayer =
  | 'hash_catalog'
  | 'hash_learned'
  | 'trace_moe'
  | 'animetrace'
  | 'vision_llm'
  | 'none'

/** Measurement of one image. */
export interface Row {
  i: number
  kind: string
  truth: number
  layer: string
  /** Layer bucket used by the report (hash split by origin). */
  bucket: RowLayer
  confident: boolean
  layersTried: string[]
  matchType: string | null
  hashOrigin: string | null
  top: number | null
  exact: boolean
  franchise: boolean
  ms: number
  geminiCalled: boolean
  error: string | null
}

/** Run options parsed from the command line. */
export interface Options {
  set: string
  out: string
  limit: number | null
  kinds: string[] | null
  noLlm: boolean
  concurrency: number
}
