/**
 * Catalog queries of the top-N index selection.
 *
 * @module scripts/scene-index/pick-top-db
 */
import { db } from '@lib/db/client'
import { sql } from 'drizzle-orm'

type Row = Record<string, unknown>

/** Types that are indexed (Music clips are excluded). */
const TYPES = ['TV', 'Movie', 'OVA', 'ONA', 'Special']

export interface TopCandidate {
  malId: number
  title: string
  members: number
  /** `coalesce(anime.episodes, count(episode rows))`. */
  episodes: number
  /** Minutes per episode from `anime.duration`; null when absent/unparsable. */
  minutes: number | null
}

/** "24 min per ep", "1 hr 30 min" -> minutes. */
export const parseMinutes = (text: string | null): number | null => {
  if (!text) return null
  const hr = /(\d+)\s*hr/.exec(text)
  const min = /(\d+)\s*min/.exec(text)
  const total = (hr ? Number(hr[1]) * 60 : 0) + (min ? Number(min[1]) : 0)
  return total > 0 ? total : null
}

const toCandidate = (r: Row): TopCandidate => ({
  malId: Number(r.mal_id),
  title: String(r.title),
  members: Number(r.members),
  episodes: Number(r.eps ?? 0),
  minutes: parseMinutes((r.duration as string | null) ?? null),
})

const types = sql.join(
  TYPES.map((t) => sql`${t}`),
  sql`, `
)

/** The `limit` most popular non-adult anime (by `members`), any indexed type. */
export const topByMembers = async (limit: number): Promise<TopCandidate[]> => {
  const { rows } = await db.execute<Row>(sql`
    SELECT a.mal_id, a.title, a.members, a.duration,
           coalesce(a.episodes, (SELECT count(*) FROM episode e
             WHERE e.anime_id = a.mal_id AND e.number > 0))::int AS eps
    FROM anime a
    WHERE NOT a.is_adult AND a.members IS NOT NULL AND a.type IN (${types})
    ORDER BY a.members DESC, a.mal_id
    LIMIT ${limit}`)
  return rows.map(toCandidate)
}

/** Non-adult anime ranked after the top `skip`, as the random-negative pool. */
export const afterTop = async (
  skip: number,
  limit: number
): Promise<TopCandidate[]> => {
  const { rows } = await db.execute<Row>(sql`
    SELECT a.mal_id, a.title, a.members, a.duration, 0 AS eps
    FROM anime a
    WHERE NOT a.is_adult AND a.members IS NOT NULL AND a.type IN (${types})
    ORDER BY a.members DESC, a.mal_id
    OFFSET ${skip} LIMIT ${limit}`)
  return rows.map(toCandidate)
}

/** Episode numbers (> 0) per anime, ascending. */
export const episodeMap = async (
  malIds: number[]
): Promise<Map<number, number[]>> => {
  const out = new Map<number, number[]>()
  if (malIds.length === 0) return out
  const ids = sql.join(
    malIds.map((i) => sql`${i}`),
    sql`, `
  )
  const { rows } = await db.execute<Row>(sql`
    SELECT anime_id, number FROM episode
    WHERE anime_id IN (${ids}) AND number > 0 ORDER BY anime_id, number`)
  for (const r of rows) {
    const id = Number(r.anime_id)
    out.set(id, [...(out.get(id) ?? []), Number(r.number)])
  }
  return out
}
