/**
 * Type definitions for anime list filter builders.
 *
 * @module domains/anime/repositories/anime-list/filters.types
 */
import type { AnimeFilters } from '@anime/types'

/**
 * Filter fields used to build SQL `WHERE` clauses (excludes pagination).
 *
 * @remarks
 * `genre` carries the requested names; the repository resolves them to
 * `genreIds` (the builder only reads the ids, so the plan sees literals).
 */
export type AnimeListFilterParams = Omit<AnimeFilters, 'page' | 'limit'> & {
  genreIds?: readonly number[]
}
