/**
 * Integration tests: the optimised carousel and list queries return exactly
 * what the legacy `GROUP BY … HAVING` / `DISTINCT` + join queries returned.
 *
 * @module domains/anime/__tests__/repositories/anime-query-equivalence.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Self-seeding with reserved ids (`999_007_xxx`),
 * removed in `afterAll`; nothing depends on catalog data.
 */
import type { Pool as PgPool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

const IDS = [999_007_101, 999_007_102, 999_007_103, 999_007_104]
const [BOTH, BANNER_ONLY, ART, ART_BOTH] = IDS
const GENRE_A = 999_007_201
const GENRE_B = 999_007_202
const NAME_A = 'Equivalence Genre A'
const NAME_B = 'Equivalence Genre B'

const LEGACY_CAROUSEL = `
  SELECT mal_id FROM anime
  WHERE mal_id IN (SELECT anime_id FROM anime_media
      WHERE media_type = ANY($1) GROUP BY anime_id
      HAVING count(DISTINCT media_type) = $2)
    AND NOT is_adult AND popularity_rank > 0 AND popularity_rank <= 1000
    AND mal_id IN (SELECT anime_id FROM anime_genre WHERE genre_id = $3)
  ORDER BY mal_id`

const LEGACY_LIST = `
  SELECT DISTINCT anime.mal_id, anime.score, anime.rank FROM anime
  LEFT JOIN anime_genre ag ON ag.anime_id = anime.mal_id
  LEFT JOIN genre g ON g.mal_id = ag.genre_id
  WHERE g.name = ANY($1)
  ORDER BY anime.score DESC NULLS LAST, anime.rank ASC NULLS LAST,
    anime.mal_id ASC
  LIMIT $2 OFFSET $3`

describe.skipIf(!enabled)('anime query equivalence (integration)', () => {
  let pool: PgPool
  let carousel: (typeof import('@anime/repositories/anime-carousel'))['animeCarouselRepository']
  let list: (typeof import('@anime/repositories/anime-list'))['animeListRepository']

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO anime (mal_id, title, type, status, score, rank, popularity_rank)
       VALUES ($1,'Equiv Both','TV','Finished Airing',9.91,1,990),
              ($2,'Equiv Banner','TV','Finished Airing',9.91,2,991),
              ($3,'Equiv Art','TV','Finished Airing',9.92,3,992),
              ($4,'Equiv ArtBoth','TV','Finished Airing',9.93,4,993)
       ON CONFLICT (mal_id) DO NOTHING`,
      IDS
    )
    await pool.query(
      `INSERT INTO anime_media (anime_id, media_type, src, size) VALUES
         ($1,'banner','https://cdn/1b.jpg','large'),
         ($1,'clearlogo','https://cdn/1l.png','large'),
         ($2,'banner','https://cdn/2b.jpg','large'),
         ($3,'clearart','https://cdn/3a.png','large'),
         ($4,'banner','https://cdn/4b.jpg','large'),
         ($4,'clearlogo','https://cdn/4l.png','large'),
         ($4,'clearart','https://cdn/4a.png','large')
       ON CONFLICT DO NOTHING`,
      [BOTH, BANNER_ONLY, ART, ART_BOTH]
    )
    await pool.query(
      `INSERT INTO genre (mal_id, name) VALUES ($1,$3),($2,$4)
       ON CONFLICT (mal_id) DO NOTHING`,
      [GENRE_A, GENRE_B, NAME_A, NAME_B]
    )
    await pool.query(
      `INSERT INTO anime_genre (anime_id, genre_id) VALUES
         ($1,$5),($2,$5),($3,$6),($4,$5),($4,$6)
       ON CONFLICT DO NOTHING`,
      [BOTH, BANNER_ONLY, ART, ART_BOTH, GENRE_A, GENRE_B]
    )
    carousel = (await import('@anime/repositories/anime-carousel'))
      .animeCarouselRepository
    list = (await import('@anime/repositories/anime-list')).animeListRepository
  }, 60_000)

  afterAll(async () => {
    await pool.query(`DELETE FROM anime_genre WHERE anime_id = ANY($1)`, [IDS])
    await pool.query(`DELETE FROM genre WHERE mal_id = ANY($1)`, [
      [GENRE_A, GENRE_B],
    ])
    await pool.query(`DELETE FROM anime_media WHERE anime_id = ANY($1)`, [IDS])
    await pool.query(`DELETE FROM anime WHERE mal_id = ANY($1)`, [IDS])
    await pool.end()
  })

  const required = [['banner', 'clearlogo'], ['clearart'], ['banner']]
  // Themed draws only: the unthemed set depends on the catalog size.
  const themes = [GENRE_A, GENRE_B]

  for (const types of required) {
    for (const genreId of themes) {
      it(`carousel [${types}] genre ${genreId} matches the legacy set`, async () => {
        const legacy = await pool.query<{ mal_id: number }>(LEGACY_CAROUSEL, [
          types,
          types.length,
          genreId,
        ])
        const rows = await carousel.getPopularWithMedia(
          1000,
          { genreId },
          types
        )
        expect(rows.map((r) => r.malId).sort((a, b) => a - b)).toEqual(
          legacy.rows.map((r) => r.mal_id)
        )
      }, 60_000)
    }
  }

  const combos = [[NAME_A], [NAME_B], [NAME_A, NAME_B], ['No Such Genre']]
  for (const genre of combos) {
    for (const [page, limit] of [
      [1, 2],
      [2, 2],
      [1, 50],
    ]) {
      it(`list [${genre}] page ${page}/${limit}: rows, order and count`, async () => {
        const legacy = await pool.query<{ mal_id: number }>(LEGACY_LIST, [
          genre,
          limit,
          (page - 1) * limit,
        ])
        const filters = { genre, parentalVariant: 'full' as const }
        const rows = await list.getAnimeList({ ...filters, page, limit })
        expect(rows.map((r) => r.malId)).toEqual(
          legacy.rows.map((r) => r.mal_id)
        )
        const total = await pool.query<{ n: string }>(
          `SELECT count(DISTINCT a.mal_id) AS n FROM anime a
           JOIN anime_genre ag ON ag.anime_id = a.mal_id
           JOIN genre g ON g.mal_id = ag.genre_id WHERE g.name = ANY($1)`,
          [genre]
        )
        expect(await list.getAnimeListCount(filters)).toBe(
          Number(total.rows[0].n)
        )
      }, 60_000)
    }
  }

  it('safe Hentai list is empty, as the legacy join query was', async () => {
    const legacy = await pool.query(
      `SELECT DISTINCT anime.mal_id FROM anime
       JOIN anime_genre ag ON ag.anime_id = anime.mal_id
       JOIN genre g ON g.mal_id = ag.genre_id
       WHERE NOT anime.is_adult AND g.name = 'Hentai'`
    )
    expect(legacy.rows).toHaveLength(0)
    const filters = { genre: ['Hentai'], parentalVariant: 'safe' as const }
    expect(await list.getAnimeList({ ...filters, page: 1, limit: 20 })).toEqual(
      []
    )
    expect(await list.getAnimeListCount(filters)).toBe(0)
  }, 60_000)
})
