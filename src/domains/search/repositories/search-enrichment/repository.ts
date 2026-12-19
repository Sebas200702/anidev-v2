/**
 * Data access for the search-only fields of the catalog search cards.
 *
 * @module domains/search/repositories/search-enrichment/repository
 */
import { db } from '@db/client'
import { wrapDb } from '@shared/errors/db-errors'
import type { SQL } from 'drizzle-orm'
import { animeEnrichmentSql, mangaEnrichmentSql } from './sql-catalog'
import {
  artistEnrichmentSql,
  characterEnrichmentSql,
  staffEnrichmentSql,
} from './sql-people'
import type {
  AnimeEnrichmentRow,
  ArtistEnrichmentRow,
  CharacterEnrichmentRow,
  MangaEnrichmentRow,
  StaffEnrichmentRow,
} from '@search/types/search-enrichment-repository-types'

/** Runs one page query, wrapping failures in a tagged `InfraError`. */
const runPage = async <Row extends Record<string, unknown>>(
  tag: string,
  ids: number[],
  query: SQL
): Promise<Row[]> => {
  return wrapDb(tag, { ids: ids.length }, async () => {
    const result = await db.execute<Row>(query)
    return result.rows as Row[]
  })
}

/**
 * Repository of the search card enrichment.
 *
 * @remarks
 * Every method runs **one** query for the whole page (`IN (…ids)`), never one
 * per card. Rows are keyed by the card id; ids without a row are omitted.
 */
export const searchEnrichmentRepository = {
  /** @throws {InfraError} On database failure (`[SEARCH_ENRICH_ANIME]`) */
  getAnime: (ids: number[]) =>
    runPage<AnimeEnrichmentRow>(
      '[SEARCH_ENRICH_ANIME]',
      ids,
      animeEnrichmentSql(ids)
    ),

  /** @throws {InfraError} On database failure (`[SEARCH_ENRICH_MANGA]`) */
  getManga: (ids: number[]) =>
    runPage<MangaEnrichmentRow>(
      '[SEARCH_ENRICH_MANGA]',
      ids,
      mangaEnrichmentSql(ids)
    ),

  /** @throws {InfraError} On database failure (`[SEARCH_ENRICH_CHARACTERS]`) */
  getCharacters: (ids: number[]) =>
    runPage<CharacterEnrichmentRow>(
      '[SEARCH_ENRICH_CHARACTERS]',
      ids,
      characterEnrichmentSql(ids)
    ),

  /** @throws {InfraError} On database failure (`[SEARCH_ENRICH_STAFF]`) */
  getStaff: (ids: number[]) =>
    runPage<StaffEnrichmentRow>(
      '[SEARCH_ENRICH_STAFF]',
      ids,
      staffEnrichmentSql(ids)
    ),

  /** @throws {InfraError} On database failure (`[SEARCH_ENRICH_ARTISTS]`) */
  getArtists: (ids: number[]) =>
    runPage<ArtistEnrichmentRow>(
      '[SEARCH_ENRICH_ARTISTS]',
      ids,
      artistEnrichmentSql(ids)
    ),
}
