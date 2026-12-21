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

/** Relation types that mean "same franchise" (adaptations and loose links excluded). */
const FRANCHISE_TYPES = [
  'Sequel',
  'Prequel',
  'Side Story',
  'Alternative Setting',
  'Alternative Version',
  'Parent Story',
  'Full Story',
  'Spin-off',
  'Summary',
]

export interface RelatedCandidate {
  malId: number
  title: string
  /** Indexed anime it is tied to, with the relation seen from the indexed side. */
  relatedTo: { malId: number; relationType: string }[]
}

const list = (xs: (string | number)[]) =>
  sql.join(
    xs.map((x) => sql`${x}`),
    sql`, `
  )

/**
 * Non-adult anime NOT in `indexed` linked to an indexed one through a
 * franchise relation (either direction of the `anime_relation` row).
 * Sorted by mal_id so the caller's seeded shuffle is reproducible.
 */
export const relatedCandidates = async (
  indexed: number[]
): Promise<RelatedCandidate[]> => {
  if (indexed.length === 0) return []
  const { rows } = await db.execute<Row>(sql`
    SELECT x.mal_id, a.title, x.indexed_id, x.relation_type FROM (
      SELECT related_anime_id AS mal_id, anime_id AS indexed_id, relation_type
        FROM anime_relation WHERE anime_id IN (${list(indexed)})
      UNION
      SELECT anime_id, related_anime_id, relation_type
        FROM anime_relation WHERE related_anime_id IN (${list(indexed)})
    ) x JOIN anime a ON a.mal_id = x.mal_id
    WHERE x.relation_type IN (${list(FRANCHISE_TYPES)})
      AND x.mal_id NOT IN (${list(indexed)}) AND NOT a.is_adult
    ORDER BY x.mal_id, x.indexed_id`)
  const by = new Map<number, RelatedCandidate>()
  for (const r of rows) {
    const malId = Number(r.mal_id)
    const c = by.get(malId) ?? { malId, title: String(r.title), relatedTo: [] }
    c.relatedTo.push({
      malId: Number(r.indexed_id),
      relationType: String(r.relation_type),
    })
    by.set(malId, c)
  }
  return [...by.values()]
}
