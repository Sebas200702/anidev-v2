/**
 * Shared column fragments of the studios and magazines searches.
 *
 * @module domains/search/repositories/search-producers/sql
 */
import { sql, type SQL } from 'drizzle-orm'

/** Row count of a search, as the `total` column. */
export const TOTAL_COLUMN_SQL = sql`count(*)::int AS total`

/** Whether the producer has a logo `/media/studio/:id/logo` can serve. */
/** Whether the magazine has a logo `/media/magazine/:id/logo` can serve. */
export const hasMagazineLogoSql = (id: SQL): SQL =>
  sql`EXISTS (SELECT 1 FROM magazine_media mm
  WHERE mm.magazine_id = ${id} AND mm.media_type = 'logo') AS "hasLogo"`

export const HAS_LOGO_COLUMN_SQL = sql`EXISTS (SELECT 1 FROM producer_media pm
  WHERE pm.producer_id = p.mal_id AND pm.media_type = 'logo') AS "hasLogo"`
