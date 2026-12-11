/**
 * SQL fragments shared by the home trending dossier queries.
 *
 * @module domains/search/repositories/home-trending/helpers
 * @remarks Every value is a bound parameter; nothing is interpolated.
 */
import { sql, type SQL } from 'drizzle-orm'

/**
 * JSON array of `{ malId, title }` of a works subquery that selects
 * `mal_id`, `title` and `rank` (lower first), in `rank` order.
 */
export const worksJsonSql = (works: SQL): SQL => sql`
  COALESCE((SELECT json_agg(json_build_object('malId', w.mal_id,
      'title', w.title) ORDER BY w.rank NULLS LAST, w.mal_id)
    FROM (${works}) w), '[]')`

/** Whether `staffId` (an expression) has a portrait in `staff_media`. */
export const hasPortraitSql = (staffId: SQL): SQL =>
  sql`EXISTS (SELECT 1 FROM staff_media sm WHERE sm.staff_id = ${staffId})`
