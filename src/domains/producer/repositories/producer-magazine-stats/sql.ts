/**
 * Credit scope of the magazine statistics.
 *
 * @module domains/producer/repositories/producer-magazine-stats/sql
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { alias, safeMangaSql } from '@people/repositories/shared/sql'
import { MAGAZINE_PAGE_ROLE } from '@producer/constants'
import { sql, type SQL } from 'drizzle-orm'

/**
 * `FROM … WHERE …` over the visible (parental `safe`) manga serialized in a
 * producer's magazine; the manga row is aliased `m`.
 *
 * @param malId - MyAnimeList producer id
 * @param joins - Extra joins on `m` (`JOIN manga_genre mg …`)
 */
export const magazineMangaFromSql = (
  malId: number,
  joins: SQL = sql``
): SQL => sql`
  FROM manga_producer mp
  JOIN manga m ON m.mal_id = mp.manga_id
  ${joins}
  WHERE mp.producer_id = ${malId} AND mp.role = ${MAGAZINE_PAGE_ROLE}
    AND ${safeMangaSql(alias('m'))}`
