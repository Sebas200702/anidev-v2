/**
 * Types of the catalog-grounded LLM disambiguation (S24).
 *
 * @module domains/search/services/image-search/grounded-types
 */

import type { AnimeDB } from '@anime/types'

/** Most entries sent in one call. */
export const GROUNDED_MAX_ENTRIES = 8

/** Small image sent to the model. */
export type Thumbnail = { mimeType: string; base64: string }

/** One franchise entry offered to the model. */
export type GroundedEntry = {
  row: AnimeDB
  /** Letter the prompt uses ("A", "B", ...). */
  label: string
  characters: string[]
  image: Thumbnail | null
}

/** The model's choice among the offered entries. */
export type GroundedVerdict = {
  /** Chosen `mal_id`, `null` for "none of them". */
  malId: number | null
  confidence: number
  reason: string
}

/** What a grounded call cost and answered. */
export type GroundedAnswer = {
  verdict: GroundedVerdict | null
  promptTokens: number | null
  completionTokens: number | null
  error?: string
}
