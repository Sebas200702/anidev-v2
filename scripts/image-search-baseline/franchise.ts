/**
 * Franchise definition ported from the Gemini evaluation (`analyze.py`):
 * relation closure (3 hops, relation types other than Character/Other, both
 * directions) or a shared title stem (first word, at least 4 chars).
 */
import { sql } from 'drizzle-orm'
import { db } from '../../src/lib/db/client'

interface IdRow extends Record<string, unknown> {
  id: number
}

const family = async (malId: number): Promise<Set<number>> => {
  const seen = new Set([malId])
  let frontier = [malId]
  for (let hop = 0; hop < 3 && frontier.length > 0; hop++) {
    const ids = sql.join(
      frontier.map((id) => sql`${id}`),
      sql`, `
    )
    const { rows } = await db.execute<IdRow>(sql`
      SELECT related_anime_id AS id FROM anime_relation
      WHERE anime_id IN (${ids}) AND relation_type NOT IN ('Character', 'Other')
      UNION
      SELECT anime_id AS id FROM anime_relation
      WHERE related_anime_id IN (${ids})
        AND relation_type NOT IN ('Character', 'Other')`)
    frontier = rows.map((r) => Number(r.id)).filter((id) => !seen.has(id))
    for (const id of frontier) seen.add(id)
  }
  return seen
}

const stem = async (malId: number): Promise<string | null> => {
  const { rows } = await db.execute<
    { title: string | null } & Record<string, unknown>
  >(sql`SELECT title FROM anime WHERE mal_id = ${malId}`)
  const first = (rows[0]?.title ?? '')
    .trim()
    .toLowerCase()
    .split(/[\s:,\-!?]+/)[0]
  return first && first.length >= 4 ? first : null
}

/** Whether `picked` is the truth, in its franchise, or shares its title stem. */
export const isFranchise = async (
  truth: number,
  picked: number
): Promise<boolean> => {
  if (picked === truth) return true
  if ((await family(truth)).has(picked)) return true
  const s = await stem(truth)
  return s !== null && (await stem(picked)) === s
}
