/**
 * Data access for the image search page: the filtered, sorted and paged
 * slice of a candidate set of anime (S27).
 *
 * @module domains/search/repositories/image-candidates/repository
 */
import { buildAnimeListFilters } from '@anime/repositories'
import { buildAnimeListSort } from '@anime/repositories/anime-list/sort'
import type { AnimeDB } from '@anime/types'
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { genre as genreTable } from '@db/schemas/anime-taxonomy'
import { dbError } from '@shared/errors/db-errors'
import { and, count, getTableColumns, inArray, sql } from 'drizzle-orm'
import type { ImageCandidatesQuery } from './types'

const { isAdult: _isAdult, ...animeColumns } = getTableColumns(anime)

/** Genre names → ids, so the list query carries literals (as the anime list). */
const resolveGenreIds = async (names: readonly string[] | undefined) => {
  if (!names?.length) return undefined
  const rows = await db
    .select({ malId: genreTable.malId })
    .from(genreTable)
    .where(inArray(genreTable.name, [...names]))
  return rows.map(({ malId }) => malId)
}

/**
 * Repository of the candidate set behind `/search/anime/img-<id>`.
 *
 * @remarks
 * Reuses {@link buildAnimeListFilters} (parental floor, genre, status, year,
 * score…) and the anime list sorts, restricted to `anime.mal_id IN (...)`, so
 * the page filters exactly like the text search. Never reads the text query.
 */
export const imageCandidatesRepository = {
  /**
   * One page of the candidates that pass the filters, plus their total.
   *
   * @throws {InfraError} On database failure (`[IMAGE_CANDIDATES_LIST]`)
   */
  async list({
    malIds,
    filters,
    byCandidateOrder,
    page,
    limit,
  }: ImageCandidatesQuery): Promise<{ rows: AnimeDB[]; total: number }> {
    if (malIds.length === 0) return { rows: [], total: 0 }
    try {
      const genreIds = await resolveGenreIds(filters.genre)
      const where = and(
        inArray(anime.malId, [...malIds]),
        ...buildAnimeListFilters({
          ...filters,
          genreIds,
          query: undefined,
          parentalVariant: 'safe',
        })
      )
      const order = byCandidateOrder
        ? [
            sql`array_position(ARRAY[${sql.join(
              malIds.map((id) => sql`${id}`),
              sql`, `
            )}]::int[], ${anime.malId})`,
          ]
        : buildAnimeListSort({ sort: filters.sort, order: filters.order })
      const [rows, totals] = await Promise.all([
        db
          .select(animeColumns)
          .from(anime)
          .where(where)
          .orderBy(...order)
          .limit(limit)
          .offset((page - 1) * limit),
        db.select({ count: count() }).from(anime).where(where),
      ])
      return { rows, total: totals[0]?.count ?? 0 }
    } catch (error) {
      throw dbError('[IMAGE_CANDIDATES_LIST]', {}, error)
    }
  },
}
