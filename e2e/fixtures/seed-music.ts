/**
 * Seeds the E2E songs: the seed song and the rows behind the anime fixture's
 * theme links, each playable (with a theme version).
 *
 * @module e2e/fixtures/seed-music
 */
import type { Pool } from 'pg'
import { SEED_FIXTURE_THEMES, SEED_MUSIC } from './seed-data'

/** Inserts the E2E music rows; safe to run repeatedly. */
export const seedMusic = async (pool: Pool) => {
  await Promise.all(
    SEED_MUSIC.map((music) =>
      pool.query(
        `INSERT INTO music (id, title, type)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, type = EXCLUDED.type`,
        [music.id, music.title, music.type]
      )
    )
  )
  await Promise.all(
    SEED_FIXTURE_THEMES.map((theme) =>
      pool.query(
        `INSERT INTO music (id, title, type)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO NOTHING`,
        [theme.id, theme.title, theme.type]
      )
    )
  )
  // A theme version makes a song playable: lists and the player page only
  // offer songs that have one (the queue specs play the fixture themes).
  // Inserted last: a version needs its music row.
  await Promise.all(
    [...SEED_MUSIC, ...SEED_FIXTURE_THEMES].map((music) =>
      pool.query(
        `INSERT INTO music_version (music_id, version, version_id)
         VALUES ($1, 1, $1) ON CONFLICT DO NOTHING`,
        [music.id]
      )
    )
  )
}
