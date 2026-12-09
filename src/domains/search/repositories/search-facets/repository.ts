/**
 * Data access for the search facet vocabulary.
 *
 * @module domains/search/repositories/search-facets/repository
 */
import { db } from '@db/client'
import { genre } from '@db/schemas/anime-taxonomy'
import { dbError } from '@shared/errors/db-errors'

export const searchFacetsRepository = {
  /**
   * Lists every genre name (a few dozen rows).
   *
   * @throws {InfraError} On database failure (`[LIST_SEARCH_GENRES]`)
   */
  async listGenreNames(): Promise<string[]> {
    try {
      const rows = await db.select({ name: genre.name }).from(genre)
      return rows.map(({ name }) => name)
    } catch (error) {
      throw dbError('[LIST_SEARCH_GENRES]', {}, error)
    }
  },
}
