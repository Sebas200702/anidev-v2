/**
 * Integration test of the description link resolver against a real Postgres.
 *
 * @module domains/people/__tests__/repositories/description-links.integration
 * @remarks Opt-in (`RUN_DB_TESTS`); seeds and removes its own probe rows.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const CHARACTER_ID = 999_019_001
const CHARACTER_MAL_ID = 999_019_101
const CHARACTER_ANILIST_ID = 999_019_201
const ANIME_ID = 999_019_011
const ANIME_ANILIST_ID = 999_019_211
const ANIME_KITSU_ID = 999_019_212
const ANIME_ANN_ID = 999_019_213
const ANIME_TMDB_ID = 999_019_214
const ANIME_TVDB_ID = 999_019_215
const ANIME_THEMES_SLUG = 'probe_link_anime_999019'
const CHARACTER_ANIDB_ID = 999_019_202
const MANGA_KITSU_ID = 999_019_222
const MANGA_ID = 999_019_021
const MANGA_ANILIST_ID = 999_019_221
const ADULT_ANIME_ID = 999_019_041
const ADULT_ANIME_ANILIST_ID = 999_019_241
const ADULT_MANGA_ID = 999_019_051
const ADULT_MANGA_ANILIST_ID = 999_019_251
const STAFF_ID = 999_019_031
const STAFF_ANILIST_ID = 999_019_231

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('descriptionLinksRepository (integration)', () => {
  let pool: PgPool
  let repository: (typeof import('@people/repositories/description-links'))['descriptionLinksRepository']

  beforeAll(async () => {
    await import('dotenv/config')
    repository = (await import('@people/repositories/description-links'))
      .descriptionLinksRepository
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    const q = (text: string, values: unknown[]) => pool.query(text, values)
    await q(
      `INSERT INTO character (mal_id, name) VALUES ($1,'Probe, Link') ON CONFLICT (mal_id) DO NOTHING`,
      [CHARACTER_ID]
    )
    await q(
      `INSERT INTO character_external (character_id, mal_id, anilist_id, anidb_id, created_at, updated_at) VALUES ($1,$2,$3,$4,now(),now())
       ON CONFLICT (character_id) DO NOTHING`,
      [CHARACTER_ID, CHARACTER_MAL_ID, CHARACTER_ANILIST_ID, CHARACTER_ANIDB_ID]
    )
    await q(
      `INSERT INTO anime (mal_id, title, type, rating) VALUES ($1,'Probe Link Anime','TV','PG-13 - Teens 13 or older')
       ON CONFLICT (mal_id) DO NOTHING`,
      [ANIME_ID]
    )
    await q(
      `INSERT INTO anime_external_ids (anime_id, anilist_id, kitsu_id, ann_id, tmdb_id, tvdb_id, anime_themes_slug, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,now(),now()) ON CONFLICT (anime_id) DO NOTHING`,
      [
        ANIME_ID,
        ANIME_ANILIST_ID,
        ANIME_KITSU_ID,
        ANIME_ANN_ID,
        ANIME_TMDB_ID,
        ANIME_TVDB_ID,
        ANIME_THEMES_SLUG,
      ]
    )
    await q(
      `INSERT INTO manga (mal_id, type, title) VALUES ($1,'manga','Probe Link Manga') ON CONFLICT (mal_id) DO NOTHING`,
      [MANGA_ID]
    )
    await q(
      `INSERT INTO manga_external_ids (manga_id, anilist_id, kitsu_id, created_at, updated_at) VALUES ($1,$2,$3,now(),now()) ON CONFLICT (manga_id) DO NOTHING`,
      [MANGA_ID, MANGA_ANILIST_ID, MANGA_KITSU_ID]
    )
    await q(
      `INSERT INTO anime (mal_id, title, type, rating) VALUES ($1,'Probe Adult Anime','TV','Rx - Hentai')
       ON CONFLICT (mal_id) DO NOTHING`,
      [ADULT_ANIME_ID]
    )
    await q(
      `INSERT INTO anime_external_ids (anime_id, anilist_id, created_at, updated_at)
       VALUES ($1,$2,now(),now()) ON CONFLICT (anime_id) DO NOTHING`,
      [ADULT_ANIME_ID, ADULT_ANIME_ANILIST_ID]
    )
    await q(
      `INSERT INTO manga (mal_id, type, title, is_adult) VALUES ($1,'manga','Probe Adult Manga',true) ON CONFLICT (mal_id) DO NOTHING`,
      [ADULT_MANGA_ID]
    )
    await q(
      `INSERT INTO manga_external_ids (manga_id, anilist_id, created_at, updated_at) VALUES ($1,$2,now(),now()) ON CONFLICT (manga_id) DO NOTHING`,
      [ADULT_MANGA_ID, ADULT_MANGA_ANILIST_ID]
    )
    await q(
      `INSERT INTO staff (mal_id, name, anilist_id) VALUES ($1,'Probe, Staff',$2) ON CONFLICT (mal_id) DO NOTHING`,
      [STAFF_ID, STAFF_ANILIST_ID]
    )
  })

  afterAll(async () => {
    const q = (text: string, values: unknown[]) => pool.query(text, values)
    await q(`DELETE FROM character WHERE mal_id = $1`, [CHARACTER_ID])
    await q(`DELETE FROM anime WHERE mal_id = ANY($1)`, [
      [ANIME_ID, ADULT_ANIME_ID],
    ])
    await q(`DELETE FROM manga WHERE mal_id = ANY($1)`, [
      [MANGA_ID, ADULT_MANGA_ID],
    ])
    await q(`DELETE FROM staff WHERE mal_id = $1`, [STAFF_ID])
    await pool.end()
  })

  it('resolves AniList and MyAnimeList refs of every kind in one pass', async () => {
    const rows = await repository.resolveRefs([
      { provider: 'anilist', kind: 'character', id: CHARACTER_ANILIST_ID },
      { provider: 'mal', kind: 'character', id: CHARACTER_MAL_ID },
      { provider: 'anilist', kind: 'anime', id: ANIME_ANILIST_ID },
      { provider: 'mal', kind: 'anime', id: ANIME_ID },
      { provider: 'anilist', kind: 'manga', id: MANGA_ANILIST_ID },
      { provider: 'mal', kind: 'manga', id: MANGA_ID },
      { provider: 'anilist', kind: 'staff', id: STAFF_ANILIST_ID },
      { provider: 'mal', kind: 'staff', id: STAFF_ID },
      { provider: 'kitsu', kind: 'anime', id: ANIME_KITSU_ID },
      { provider: 'ann', kind: 'anime', id: ANIME_ANN_ID },
      { provider: 'tmdb', kind: 'anime', id: ANIME_TMDB_ID },
      { provider: 'tvdb', kind: 'anime', id: ANIME_TVDB_ID },
      { provider: 'animethemes', kind: 'anime', id: ANIME_THEMES_SLUG },
      { provider: 'kitsu', kind: 'manga', id: MANGA_KITSU_ID },
      { provider: 'anidb', kind: 'character', id: CHARACTER_ANIDB_ID },
      { provider: 'mal', kind: 'anime', id: 999_019_999 },
    ])
    const find = (kind: string, provider: string) =>
      rows.find((row) => row.kind === kind && row.provider === provider)
    expect(find('character', 'anilist')).toMatchObject({
      refId: String(CHARACTER_ANILIST_ID),
      id: CHARACTER_ID,
    })
    expect(find('character', 'mal')).toMatchObject({
      refId: String(CHARACTER_MAL_ID),
      id: CHARACTER_ID,
    })
    expect(find('anime', 'anilist')).toMatchObject({
      refId: String(ANIME_ANILIST_ID),
      id: ANIME_ID,
      name: 'Probe Link Anime',
    })
    expect(find('anime', 'mal')).toMatchObject({
      refId: String(ANIME_ID),
      id: ANIME_ID,
    })
    expect(find('manga', 'anilist')).toMatchObject({ id: MANGA_ID })
    expect(find('manga', 'mal')).toMatchObject({ id: MANGA_ID })
    expect(find('staff', 'anilist')).toMatchObject({
      id: STAFF_ID,
      name: 'Probe, Staff',
    })
    expect(find('staff', 'mal')).toMatchObject({ id: STAFF_ID })
    for (const provider of ['kitsu', 'ann', 'tmdb', 'tvdb', 'animethemes']) {
      expect(find('anime', provider), provider).toMatchObject({ id: ANIME_ID })
    }
    expect(find('manga', 'kitsu')).toMatchObject({ id: MANGA_ID })
    expect(find('character', 'anidb')).toMatchObject({ id: CHARACTER_ID })
    expect(find('anime', 'animethemes')?.refId).toBe(ANIME_THEMES_SLUG)
    expect(rows).toHaveLength(15)
  })

  it('never resolves an adult anime or manga', async () => {
    const rows = await repository.resolveRefs([
      { provider: 'mal', kind: 'anime', id: ADULT_ANIME_ID },
      { provider: 'anilist', kind: 'anime', id: ADULT_ANIME_ANILIST_ID },
      { provider: 'mal', kind: 'manga', id: ADULT_MANGA_ID },
      { provider: 'anilist', kind: 'manga', id: ADULT_MANGA_ANILIST_ID },
    ])
    expect(rows).toEqual([])
  })

  it('returns nothing for an empty ref list', async () => {
    expect(await repository.resolveRefs([])).toEqual([])
  })
})
