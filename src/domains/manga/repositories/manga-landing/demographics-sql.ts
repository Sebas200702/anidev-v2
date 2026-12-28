/**
 * Query of the manga landing reader groups.
 *
 * @module domains/manga/repositories/manga-landing/demographics-sql
 */
import {
  mangaDemographicLinksSql,
  mangaInDemographicSql,
} from '@manga/repositories/shared'
import { alias, safeMangaSql } from '@people/repositories/shared'
import { sql, type SQL } from 'drizzle-orm'
import { LANDING_DEMOGRAPHICS } from './constants'
import { hasCoverSql, list } from './run'

const m = alias('m')

/**
 * Size and three best-known covers of each reader group.
 *
 * @remarks Groups are counted on their own; the covers walk the works from the
 * most read one and stop at the third, so the cover test runs on a few rows
 * instead of every link.
 */
export const demographicsSql = (): SQL => {
  const counted = mangaDemographicLinksSql(
    (name) => sql`${name} IN (${list(LANDING_DEMOGRAPHICS)})`
  )
  // `grp`: both helpers already use `g`, which would shadow the outer row.
  // The helper correlates to the unaliased `manga` table.
  const member = mangaInDemographicSql((name) => sql`${name} = grp.name`)
  const work = sql.raw('manga')

  return sql`SELECT grp.name, grp.count,
      NULLIF(ARRAY(SELECT manga.mal_id FROM manga
        WHERE ${safeMangaSql(work)} AND ${member} AND ${hasCoverSql(work)}
        ORDER BY manga.members DESC NULLS LAST, manga.mal_id
        LIMIT 3), '{}') AS "coverIds"
    FROM (SELECT l.name, count(*)::int AS count
      FROM (${counted}) l
      JOIN manga m ON m.mal_id = l.manga_id
      WHERE ${safeMangaSql(m)}
      GROUP BY l.name) grp`
}
