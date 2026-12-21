/**
 * Builders of the hash layer's `ImageSearchResult` (S13, S19).
 *
 * @module domains/search/services/image-search/hash-result
 */

import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import type { HashDecision } from './hash-decide'

/** Evidence of a hash match; distances only for perceptual matches. */
export const toHashMatch = (
  d: HashDecision
): NonNullable<ImageSearchResult['hashMatch']> => ({
  mediaType: d.mediaType,
  origin: d.origin,
  ...(d.learnedSource ? { learnedSource: d.learnedSource } : {}),
  ...(d.matchType === 'perceptual_match'
    ? { phashDistance: d.phashDistance, dhashDistance: d.dhashDistance }
    : {}),
})

/** The confident answer for one anime. */
export const singleResult = (
  found: HashDecision,
  results: ImageSearchResult['results']
): ImageSearchResult => ({
  layer: 'hash',
  confident: true,
  layersTried: ['hash'],
  results,
  traceMoe: null,
  detections: [],
  llmHint: null,
  matchType: found.matchType,
  hashMatch: toHashMatch(found),
})

/**
 * The not-confident answer for several anime: `results` is the flat
 * candidate list in group order, `best` is the strongest match.
 */
export const multiResult = (
  best: HashDecision,
  candidateGroups: NonNullable<ImageSearchResult['candidateGroups']>
): ImageSearchResult => ({
  layer: 'hash',
  confident: false,
  layersTried: ['hash'],
  results: candidateGroups.flatMap((g) => g.results),
  traceMoe: null,
  detections: [],
  llmHint: null,
  matchType: best.matchType,
  hashMatch: toHashMatch(best),
  candidateGroups,
})
