/**
 * Shared ordering/helpers of the system-playlist queries.
 *
 * @module domains/music/repositories/system-playlist-tracks/order
 */
import { anime } from '@db/schemas/anime'
import { asc, sql } from 'drizzle-orm'
import { music } from '@db/schemas/music'

/** Best-scored anime first, `music.id` as the stable tie-break. */
export const byAnimeScore = () => [
  sql`max(${anime.score}) desc nulls last`,
  asc(music.id),
]

/** Season name -> chronological rank inside a year. */
export const seasonRank = sql`case ${anime.season}
  when 'winter' then 1 when 'spring' then 2
  when 'summer' then 3 when 'fall' then 4 end`

export const trackIds = (rows: { id: number }[]) => rows.map((row) => row.id)
