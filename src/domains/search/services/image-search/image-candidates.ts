/**
 * Candidate set of an image search page (S27).
 *
 * @module domains/search/services/image-search/image-candidates
 */
import type { ImageSearchResult } from '@search/schemas/image-search-schema'

/**
 * MAL ids the image search page lists, best match first: the image's own
 * entry when known (`franchise.imageEntry`), the franchise primary, its watch order, then the result cards. Deduplicated; the order
 * is the default "relevance" rank of the page.
 */
export function buildImageCandidates(result: ImageSearchResult): number[] {
  const { franchise } = result
  const ids = [
    ...(franchise?.imageEntry ? [franchise.imageEntry.malId] : []),
    ...(franchise
      ? [franchise.primary.malId, ...franchise.watchOrder.map((e) => e.malId)]
      : []),
    ...result.results.map((card) => card.malId),
  ]
  return [...new Set(ids)]
}
