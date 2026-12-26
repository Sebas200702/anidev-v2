/**
 * The columns every calendar card needs, over an `anime a` row.
 *
 * @module domains/anime/repositories/calendar/columns
 */
import { DEFAULT_PRODUCER_TITLE_TYPE } from '@producer/constants'
import { sql } from 'drizzle-orm'

const isoDate = (column: string) =>
  sql.raw(`to_char(${column} AT TIME ZONE 'UTC', 'YYYY-MM-DD')`)

export const calendarColumns = sql`a.mal_id AS "malId", a.title, a.type,
  a.score, a.members, a.episodes, a.status,
  CASE WHEN coalesce(a.broadcast_timezone, '') IN ('', 'Asia/Tokyo')
    THEN a.broadcast_day END AS "broadcastDay",
  CASE WHEN coalesce(a.broadcast_timezone, '') IN ('', 'Asia/Tokyo')
    THEN a.broadcast_time END AS "broadcastTime",
  ${isoDate('a.aired_from')} AS "airedFrom",
  ${isoDate('a.aired_to')} AS "airedTo",
  (SELECT pt.title FROM anime_producer ap
    JOIN producer_title pt ON pt.producer_id = ap.producer_id
      AND pt.type = ${DEFAULT_PRODUCER_TITLE_TYPE}
    WHERE ap.anime_id = a.mal_id AND ap.role = 'studio'
    ORDER BY pt.id LIMIT 1) AS studio,
  (SELECT array_agg(g.name ORDER BY g.mal_id) FROM anime_genre ag
    JOIN genre g ON g.mal_id = ag.genre_id
    WHERE ag.anime_id = a.mal_id) AS genres,
  EXISTS (SELECT 1 FROM anime_media am
    WHERE am.anime_id = a.mal_id AND am.media_type = 'banner')
    AS "hasBanner"`
