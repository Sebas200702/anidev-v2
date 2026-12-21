/**
 * Types of the image-candidates repository.
 *
 * @module domains/search/repositories/image-candidates/types
 */
import type { AnimeFilters } from '@anime/types'

/** Query of {@link imageCandidatesRepository.list}. */
export interface ImageCandidatesQuery {
  /** MAL ids of the candidate set, best match first. */
  malIds: readonly number[]
  /** The page's catalog filters (the same set the anime list takes). */
  filters: Omit<AnimeFilters, 'page' | 'limit'>
  /** Order by the position in `malIds` instead of `filters.sort`. */
  byCandidateOrder: boolean
  page: number
  limit: number
}
