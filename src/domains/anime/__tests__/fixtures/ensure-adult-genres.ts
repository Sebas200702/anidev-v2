/**
 * Test helper: make the adult genres exist on a fresh database.
 *
 * @module domains/anime/__tests__/fixtures/ensure-adult-genres
 * @remarks
 * The triggers match adult genres by name. A CI database seeded only by
 * `db:seed:e2e` has no `Hentai`/`Erotica` rows, so specs insert the missing
 * ones under reserved ids and delete only what they created.
 */
import type { Pool } from 'pg'

const RESERVED: Record<string, number> = {
  Hentai: 900_000_012,
  Erotica: 900_000_049,
}

export interface AdultGenres {
  /** `genre.mal_id` by name for every requested genre. */
  ids: Record<string, number>
  /** Removes the genres this call created (no-op for pre-existing ones). */
  cleanup: () => Promise<void>
}

export const ensureAdultGenres = async (
  pool: Pool,
  names: readonly string[] = ['Hentai', 'Erotica']
): Promise<AdultGenres> => {
  const ids: Record<string, number> = {}
  const created: number[] = []
  for (const name of names) {
    const found = await pool.query<{ mal_id: number }>(
      'SELECT mal_id FROM genre WHERE name = $1 ORDER BY mal_id LIMIT 1',
      [name]
    )
    if (found.rows[0]) {
      ids[name] = found.rows[0].mal_id
      continue
    }
    const id = RESERVED[name]
    await pool.query(
      'INSERT INTO genre (mal_id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [id, name]
    )
    ids[name] = id
    created.push(id)
  }
  return {
    ids,
    cleanup: async () => {
      if (created.length)
        await pool.query('DELETE FROM genre WHERE mal_id = ANY($1)', [created])
    },
  }
}
