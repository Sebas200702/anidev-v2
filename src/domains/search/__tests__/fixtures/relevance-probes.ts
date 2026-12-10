/**
 * Probe rows of the search relevance integration spec.
 *
 * @module domains/search/__tests__/fixtures/relevance-probes
 * @remarks
 * Ids `999_077_xxx` and made-up words, so no catalog row competes with them.
 * Not a test file (no `.test` suffix).
 */
import type { Pool } from 'pg'

/** `[malId, title, members]` */
export const PROBE_ANIME = [
  [999_077_001, 'Zqvx Probe', 10],
  [999_077_002, 'Zqvx Probe Second Season', 1000],
  [999_077_003, 'Zqvx Probeset', 5000],
  [999_077_004, 'Thezqvx probeish', 9000],
  [999_077_005, 'Unrelated Probe Title', 1],
  [999_077_006, 'Zqvx Probe Extra', 1000],
] as const

/** `[malId, name, anime staff credits]` */
export const PROBE_STAFF = [
  [999_077_051, 'Zqvhana, Zqvkana', 0],
  [999_077_052, 'Zqvhana, Zqvkana Jr', 0],
  [999_077_053, 'Zqvhanazawa, Zqvkanako', 0],
  [999_077_054, 'Zqvkana Zqvhana', 2],
] as const

/** `[malId, Default title, works]` */
export const PROBE_STUDIOS = [
  [999_077_101, 'Zqvpierrot', 1],
  [999_077_102, 'Studio Zqvpierrot Animation', 3],
  [999_077_103, 'Zqvpierrot X', 3],
  [999_077_104, 'Zqvpierrotfilms', 5],
  [999_077_105, 'Zqvpierrot Studio Big', 4],
] as const

const animeIds = PROBE_ANIME.map(([id]) => id)
const staffIds = PROBE_STAFF.map(([id]) => id)
const studioIds = PROBE_STUDIOS.map(([id]) => id)

/** Deletes every probe row (children first). */
export const removeRelevanceProbes = async (pool: Pool): Promise<void> => {
  const deletes: [string, number[]][] = [
    ['DELETE FROM anime_producer WHERE producer_id = ANY($1)', studioIds],
    ['DELETE FROM producer_title WHERE producer_id = ANY($1)', studioIds],
    ['DELETE FROM producer WHERE mal_id = ANY($1)', studioIds],
    ['DELETE FROM anime_staff WHERE staff_id = ANY($1)', staffIds],
    ['DELETE FROM staff WHERE mal_id = ANY($1)', staffIds],
    ['DELETE FROM anime_title_synonym WHERE anime_id = ANY($1)', animeIds],
    ['DELETE FROM anime WHERE mal_id = ANY($1)', animeIds],
  ]
  for (const [statement, ids] of deletes) await pool.query(statement, [ids])
}

/**
 * Seeds the probes: anime (one only exact through a synonym), staff with
 * `anime_staff` credits, and studios with `anime_producer` works.
 */
export const seedRelevanceProbes = async (pool: Pool): Promise<void> => {
  for (const [id, title, members] of PROBE_ANIME) {
    await pool.query(
      'INSERT INTO anime (mal_id, title, members) VALUES ($1, $2, $3)',
      [id, title, members]
    )
  }
  await pool.query(
    'INSERT INTO anime_title_synonym (anime_id, title) VALUES ($1, $2)',
    [999_077_005, 'Zqvx Probe']
  )

  for (const [id, name, credits] of PROBE_STAFF) {
    await pool.query('INSERT INTO staff (mal_id, name) VALUES ($1, $2)', [
      id,
      name,
    ])
    for (const animeId of animeIds.slice(0, credits)) {
      await pool.query(
        `INSERT INTO anime_staff (anime_id, staff_id, role)
         VALUES ($1, $2, 'Director')`,
        [animeId, id]
      )
    }
  }

  for (const [id, title, works] of PROBE_STUDIOS) {
    await pool.query('INSERT INTO producer (mal_id) VALUES ($1)', [id])
    await pool.query(
      `INSERT INTO producer_title (producer_id, type, title)
       VALUES ($1, 'Default', $2)`,
      [id, title]
    )
    for (const animeId of animeIds.slice(0, works)) {
      await pool.query(
        `INSERT INTO anime_producer (anime_id, producer_id, role)
         VALUES ($1, $2, 'studio')`,
        [animeId, id]
      )
    }
  }
}
