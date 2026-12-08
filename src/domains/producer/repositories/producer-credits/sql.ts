/**
 * Visible (parental `safe`) credits of producers across anime and manga.
 *
 * @module domains/producer/repositories/producer-credits/sql
 * @remarks
 * Counts must match the works the `/anime` and `/manga` sub-routes list, so an
 * adult work is never counted. Every value is a bound parameter.
 */
import {
  alias,
  safeAnimeSql,
  safeMangaSql,
} from '@people/repositories/shared/sql'
import type { ProducerRole } from '@producer/types'
import { sql, type SQL } from 'drizzle-orm'

/** Optional narrowing of the credit rows. */
export interface SafeCreditsFilter {
  /** Keep only the credits of this producer. */
  producerId?: number
  /** Keep only credits with this role. */
  role?: ProducerRole
}

const AND_SEPARATOR = sql.raw(' AND ')

const whereOf = (conditions: SQL[]): SQL =>
  conditions.length > 0
    ? sql`AND ${sql.join(conditions, AND_SEPARATOR)}`
    : sql``

/**
 * `producer_id, role` rows of every visible credit (anime + manga).
 *
 * @param filter - Optional producer / role narrowing
 * @returns A `SELECT … UNION ALL SELECT …` to use as `FROM (…) c`
 */
export const safeCreditsSql = ({
  producerId,
  role,
}: SafeCreditsFilter): SQL => {
  const conditions = (table: string): SQL[] => [
    ...(producerId === undefined
      ? []
      : [sql`${sql.raw(table)}.producer_id = ${producerId}`]),
    ...(role === undefined ? [] : [sql`${sql.raw(table)}.role = ${role}`]),
  ]

  return sql`SELECT ap.producer_id, ap.role FROM anime_producer ap
    JOIN anime a ON a.mal_id = ap.anime_id
    WHERE ${safeAnimeSql(alias('a'))} ${whereOf(conditions('ap'))}
    UNION ALL
    SELECT mp.producer_id, mp.role FROM manga_producer mp
    JOIN manga m ON m.mal_id = mp.manga_id
    WHERE ${safeMangaSql(alias('m'))} ${whereOf(conditions('mp'))}`
}
