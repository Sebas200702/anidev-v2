/**
 * Franchise block (S25) of a hash-layer answer.
 *
 * @module domains/search/services/image-search/hash-franchise
 */

import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import { buildFranchise, type FranchiseRequest } from './franchise-block'
import type { HashDeps } from './hash-types'

/** `result` plus its `franchise` block when one applies; never throws. */
export async function withFranchise(
  result: ImageSearchResult,
  req: FranchiseRequest,
  deps: HashDeps
): Promise<ImageSearchResult> {
  const franchiseComponents = deps.franchiseComponents ?? deps.groupByFranchise
  if (!franchiseComponents) return result
  const franchise = await buildFranchise(req, {
    franchiseComponents,
    findAnimeByMalIds: deps.findAnimeByMalIds,
    hydrate: deps.hydrate,
  })
  return franchise ? { ...result, franchise } : result
}
