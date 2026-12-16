/**
 * E2E seed that makes the home carousel render on an empty catalog.
 *
 * @module e2e/fixtures/seed-carousel
 * @remarks
 * A slide needs a banner and a clear logo, a safe rating and a popularity
 * rank between 1 and the carousel cap. A fresh CI database has no real MAL
 * data, so the second seeded anime ("Beta", which already has the profile
 * banner) gets the logo and the lowest rank that still qualifies: against a
 * populated local database real titles sort first. The image URLs are
 * placeholders; specs that load the home answer `/media/**` themselves.
 */
import type { Pool } from 'pg'
import { SEED_BANNER_ANIME_MAL_ID } from './seed-profile-images'

/** Popularity rank of the seeded slide: last place under the cap of 1000. */
const SEED_CAROUSEL_POPULARITY_RANK = 999

/**
 * Upserts the clear logo and the popularity rank of the seeded slide.
 *
 * @param pool - Open connection pool to the target database
 */
export async function seedCarousel(pool: Pool): Promise<void> {
  await pool.query(
    `INSERT INTO anime_media (anime_id, media_type, src, size, source)
     VALUES ($1, 'clearlogo', 'https://example.invalid/e2e-logo.png', 'large', 'e2e')
     ON CONFLICT DO NOTHING`,
    [SEED_BANNER_ANIME_MAL_ID]
  )
  await pool.query(
    `UPDATE anime SET popularity_rank = $2
     WHERE mal_id = $1 AND popularity_rank IS NULL`,
    [SEED_BANNER_ANIME_MAL_ID, SEED_CAROUSEL_POPULARITY_RANK]
  )
}
