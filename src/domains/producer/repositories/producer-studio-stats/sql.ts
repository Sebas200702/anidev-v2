/**
 * Credit scope of the studio statistics.
 *
 * @module domains/producer/repositories/producer-studio-stats/sql
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { alias, safeAnimeSql } from '@people/repositories/shared/sql'
import { STUDIO_PAGE_ROLE } from '@producer/constants'
import { sql, type SQL } from 'drizzle-orm'

/**
 * `FROM … WHERE …` over the visible (parental `safe`) anime a producer is
 * credited on **as a studio**; a `producer`-role credit is not a studio work.
 * The anime row is aliased `a`.
 *
 * @param malId - MyAnimeList producer id
 * @param joins - Extra joins on `a` (`JOIN anime_genre ag ...`)
 */
export const studioAnimeFromSql = (
  malId: number,
  joins: SQL = sql``
): SQL => sql`
  FROM anime_producer ap
  JOIN anime a ON a.mal_id = ap.anime_id
  ${joins}
  WHERE ap.producer_id = ${malId} AND ap.role = ${STUDIO_PAGE_ROLE}
    AND ${safeAnimeSql(alias('a'))}`
