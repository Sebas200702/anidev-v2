/**
 * Integration test: filtering the artwork lookup by media type leaves the
 * mapped carousel slide and home feature unchanged.
 *
 * @module domains/anime/__tests__/services/anime-artwork-filter.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Self-seeding with reserved ids (`999_008_xxx`),
 * removed in `afterAll`.
 */
import type { Pool as PgPool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS
const IDS = [999_008_101, 999_008_102]
const TYPES = [
  'poster',
  'background',
  'banner',
  'clearlogo',
  'clearart',
  'icon',
]

describe.skipIf(!enabled)('anime artwork type filter (integration)', () => {
  let pool: PgPool

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO anime (mal_id, title, type, status, popularity_rank)
       VALUES ($1,'Artwork Probe A','TV','Finished Airing',994),
              ($2,'Artwork Probe B','TV','Finished Airing',995)
       ON CONFLICT (mal_id) DO NOTHING`,
      IDS
    )
    for (const id of IDS) {
      for (const type of TYPES) {
        for (const size of ['large', 'medium']) {
          await pool.query(
            `INSERT INTO anime_media (anime_id, media_type, src, size)
             VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`,
            [id, type, `https://cdn/${id}/${type}-${size}.jpg`, size]
          )
        }
      }
    }
  }, 60_000)

  afterAll(async () => {
    await pool.query(`DELETE FROM anime_media WHERE anime_id = ANY($1)`, [IDS])
    await pool.query(`DELETE FROM anime WHERE mal_id = ANY($1)`, [IDS])
    await pool.end()
  })

  it('maps the same slide and feature with or without the filter', async () => {
    const { getAnimeMediaByIds } = await import(
      '@media/services/get-anime-media'
    )
    const { ANIME_ARTWORK_MEDIA_TYPES } = await import('@anime/constants')
    const { mapCarouselItem } = await import('@anime/mappers/anime-carousel')
    const { mapAnimeFeature } = await import('@anime/mappers/anime-feature')
    const { db } = await import('@db/client')
    const { anime: animeTable } = await import('@db/schemas/anime')
    const { inArray } = await import('drizzle-orm')

    const all = await getAnimeMediaByIds(IDS)
    const filtered = await getAnimeMediaByIds(IDS, ANIME_ARTWORK_MEDIA_TYPES)
    expect(Object.values(filtered).flat().length).toBeLessThan(
      Object.values(all).flat().length
    )

    const anime = await db
      .select()
      .from(animeTable)
      .where(inArray(animeTable.malId, IDS))
    expect(anime).toHaveLength(2)
    for (const row of anime) {
      const input = (media: typeof all) => ({
        anime: row,
        media: media[row.malId] ?? [],
        genres: [],
      })
      expect(mapCarouselItem(input(filtered))).toEqual(
        mapCarouselItem(input(all))
      )
      expect(mapAnimeFeature(input(filtered))).toEqual(
        mapAnimeFeature(input(all))
      )
    }
  }, 60_000)
})
