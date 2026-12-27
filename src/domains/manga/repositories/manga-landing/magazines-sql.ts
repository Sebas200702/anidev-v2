/**
 * Query of the manga landing magazines.
 *
 * @module domains/manga/repositories/manga-landing/magazines-sql
 */
import { MANGA_MAGAZINE_ROLE } from '@manga/constants'
import { alias, safeMangaSql } from '@people/repositories/shared'
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { isMagazineNameSql } from '@producer/repositories/producer-names'
import { sql, type SQL } from 'drizzle-orm'

/**
 * Producers by the readers of their serialized works.
 *
 * @remarks MAL shares ids between studios and magazines, so the name is the
 * magazine title ({@link isMagazineNameSql}). It is picked after grouping:
 * the rule runs once per producer read, not once per credit.
 */
export const magazinesSql = (limit: number): SQL => sql`SELECT
    g.producer_id AS "malId", coalesce(mg.name, t.title) AS name, g.count
  FROM (SELECT mp.producer_id, count(*)::int AS count,
      sum(m.members) AS readers
    FROM manga_producer mp
    JOIN manga m ON m.mal_id = mp.manga_id AND ${safeMangaSql(alias('m'))}
    WHERE mp.role = ${MANGA_MAGAZINE_ROLE}
    GROUP BY mp.producer_id
    -- Ordered here so the LIMIT stops the title lookups early.
    ORDER BY sum(m.members) DESC NULLS LAST, mp.producer_id) g
  JOIN LATERAL (SELECT pt.title FROM producer_title pt
    WHERE pt.producer_id = g.producer_id
      AND pt.type = ${DEFAULT_PRODUCER_TITLE_TYPE}
      AND ${isMagazineNameSql(sql.raw('pt'))}
    ORDER BY pt.id LIMIT 1) t ON true
  LEFT JOIN magazine mg ON mg.mal_id = g.producer_id
  ORDER BY g.readers DESC NULLS LAST, g.producer_id
  LIMIT ${limit}`
