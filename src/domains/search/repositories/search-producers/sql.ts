/**
 * Shared column fragments of the studios and magazines searches.
 *
 * @module domains/search/repositories/search-producers/sql
 */
import { sql } from 'drizzle-orm'

/** Row count of a search, as the `total` column. */
export const TOTAL_COLUMN_SQL = sql`count(*)::int AS total`

/** Whether the producer has a logo `/media/studio/:id/logo` can serve. */
export const HAS_LOGO_COLUMN_SQL = sql`EXISTS (SELECT 1 FROM producer_media pm
  WHERE pm.producer_id = p.mal_id AND pm.media_type = 'logo') AS "hasLogo"`
