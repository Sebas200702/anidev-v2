/**
 * Data access for the studios and magazines searches.
 *
 * @module domains/search/repositories/search-producers/repository
 */
import { db } from '@db/client'
import { dbError } from '@shared/errors/db-errors'
import { sql, type SQL } from 'drizzle-orm'
import { magazineOrderSql, studioOrderSql } from './filters'
import { magazinesQuerySql } from './magazines-sql'
import { studiosQuerySql } from './studios-sql'
import type {
  MagazineSearchQuery,
  MagazineSearchRow,
  ProducerSearchQuery,
  StudioSearchQuery,
  StudioSearchRow,
} from './types'

const rowsOf = async <Row extends Record<string, unknown>>(
  tag: string,
  query: SQL
): Promise<Row[]> => {
  try {
    return (await db.execute<Row>(query)).rows as Row[]
  } catch (error) {
    throw dbError(tag, {}, error)
  }
}

const TOTAL = sql`count(*)::int AS total`

const countOf = async (tag: string, query: SQL): Promise<number> => {
  const [row] = await rowsOf<{ total: number }>(tag, query)
  return row?.total ?? 0
}

/** `ORDER BY` of the requested sort, then the page. */
const pageOf = ({ page, limit }: ProducerSearchQuery, order: SQL): SQL =>
  sql`ORDER BY ${order}
    LIMIT ${limit} OFFSET ${(page - 1) * limit}`

/** Whether the producer has a logo `/media/studio/:id/logo` can serve. */
const HAS_LOGO = sql`EXISTS (SELECT 1 FROM producer_media pm
  WHERE pm.producer_id = p.mal_id AND pm.media_type = 'logo') AS "hasLogo"`

/**
 * Repository of the producer searches.
 *
 * @remarks
 * The `producer` table merges MAL anime companies and manga magazines that
 * share ids; studios only see company titles and magazines only magazine
 * titles (see `titles.ts`). With a query both rank the closest title
 * first, then by `works` (`rank.ts`); without one they browse by `works`.
 * Filters and sorts live in `filters.ts`.
 */
export const searchProducersRepository = {
  /** @throws {InfraError} On database failure (`[SEARCH_STUDIOS]`) */
  getStudios: (query: StudioSearchQuery) =>
    rowsOf<StudioSearchRow>(
      '[SEARCH_STUDIOS]',
      studiosQuerySql(
        query,
        sql`p.mal_id AS "malId", n.title AS name, w.works, p.established,
          r.role, ${HAS_LOGO}`,
        pageOf(query, studioOrderSql(query))
      )
    ),

  /** @throws {InfraError} On database failure (`[COUNT_SEARCH_STUDIOS]`) */
  countStudios: (query: StudioSearchQuery) =>
    countOf('[COUNT_SEARCH_STUDIOS]', studiosQuerySql(query, TOTAL)),

  /** @throws {InfraError} On database failure (`[SEARCH_MAGAZINES]`) */
  getMagazines: (query: MagazineSearchQuery) =>
    rowsOf<MagazineSearchRow>(
      '[SEARCH_MAGAZINES]',
      magazinesQuerySql(
        query,
        sql`p.mal_id AS "malId", n.title AS name, w.works,
          tm.mal_id AS "topMangaId", tm.title AS "topMangaTitle", ${HAS_LOGO}`,
        pageOf(query, magazineOrderSql(query))
      )
    ),

  /** @throws {InfraError} On database failure (`[COUNT_SEARCH_MAGAZINES]`) */
  countMagazines: (query: MagazineSearchQuery) =>
    countOf('[COUNT_SEARCH_MAGAZINES]', magazinesQuerySql(query, TOTAL)),
}
