/**
 * Adds the franchise-first block (S25) to a finished cascade result.
 *
 * @module domains/search/services/image-search/franchise-attach
 * @remarks
 * Two cases: a not-confident Vision LLM answer (a franchise, not the entry:
 * the franchise becomes the answer) and an exact answer that is a sequel
 * (a "start with" line). Anything else is returned untouched, so a result
 * without a franchise serializes exactly as before.
 */

import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import {
  buildFranchise,
  type FranchiseProviders,
  type FranchiseRequest,
} from './franchise-block'
import type { CascadeState } from './layers'
import type { MergedResult } from './merge'

function requestFor(
  state: CascadeState,
  merged: MergedResult
): FranchiseRequest | null {
  const group = state.llmGroups?.[0]
  if (merged.layer === 'vision_llm' && !merged.confident && group) {
    return {
      seeds: group.results.map((c) => c.malId),
      name: group.franchise,
      probableId: state.llmProbableId ?? null,
    }
  }
  const top = merged.confident ? merged.results[0] : undefined
  if (!top) return null
  const id =
    merged.layer === 'scene' ? (state.sceneMeta?.malId ?? top.malId) : top.malId
  const modelOnly = merged.layer === 'vision_llm' && !state.coverMatch
  return { seeds: [id], probableId: id, exact: true, modelOnly }
}

/** `result` plus its `franchise` block, when one applies. */
export async function attachFranchise(
  result: ImageSearchResult,
  state: CascadeState,
  merged: MergedResult | null,
  providers: FranchiseProviders
): Promise<ImageSearchResult> {
  const req = merged ? requestFor(state, merged) : null
  if (!req) return result
  const franchise = await buildFranchise(req, providers)
  return franchise ? { ...result, franchise } : result
}
