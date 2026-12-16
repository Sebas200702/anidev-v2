/**
 * Catalog queries of the pilot selection.
 *
 * @module scripts/scene-index/pick-db
 */
import { db } from '@lib/db/client'
import { sql } from 'drizzle-orm'

export interface Candidate {
  malId: number
  title: string
  members: number
  episodes: number
}

type Row = Record<string, unknown>

/** Non-adult TV anime by popularity, with at least `minEpisodes` episode rows. */
export const candidates = async (
  minEpisodes: number,
  limit: number
): Promise<Candidate[]> => {
  const { rows } = await db.execute<Row>(sql`
    SELECT a.mal_id, a.title, a.members, count(e.id)::int AS eps
    FROM anime a JOIN episode e ON e.anime_id = a.mal_id AND e.number > 0
    WHERE NOT a.is_adult AND a.type = 'TV' AND a.members IS NOT NULL
    GROUP BY a.mal_id, a.title, a.members
    HAVING count(e.id) >= ${minEpisodes}
    ORDER BY a.members DESC, a.mal_id
    LIMIT ${limit}`)
  return rows.map((r) => ({
    malId: Number(r.mal_id),
    title: String(r.title),
    members: Number(r.members),
    episodes: Number(r.eps),
  }))
}

/** Episode numbers (> 0) of an anime, ascending. */
export const episodeNumbers = async (malId: number): Promise<number[]> => {
  const { rows } = await db.execute<Row>(
    sql`SELECT number FROM episode WHERE anime_id = ${malId} AND number > 0 ORDER BY number`
  )
  return rows.map((r) => Number(r.number))
}
