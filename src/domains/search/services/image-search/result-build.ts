/**
 * Assembles the cascade result of one search from the cascade state.
 *
 * @module domains/search/services/image-search/result-build
 */

import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import type { CascadeState } from './layers'
import type { MergedResult } from './merge'

/**
 * Result payload. `scene` is present only for a scene-index answer, so a
 * search without the scene layer serializes exactly as before.
 */
export function buildCascadeResult(
  state: CascadeState,
  merged: MergedResult | null
): ImageSearchResult {
  return {
    layer: merged?.layer ?? 'none',
    confident: merged?.confident ?? false,
    layersTried: state.layersTried,
    results: merged?.results ?? [],
    traceMoe: state.traceMoeMeta,
    ...(state.sceneMeta && merged?.layer === 'scene'
      ? { scene: state.sceneMeta }
      : {}),
    detections: state.detections,
    llmHint: state.llmHint,
    ...(merged?.layer === 'vision_llm' &&
    !merged.confident &&
    state.llmGroups?.length
      ? { candidateGroups: state.llmGroups }
      : {}),
  }
}
