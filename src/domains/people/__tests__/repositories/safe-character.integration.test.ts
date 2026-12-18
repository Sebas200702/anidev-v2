/**
 * Integration tests for the character parental floor against a real Postgres.
 *
 * @module domains/people/__tests__/repositories/safe-character.integration
 * @remarks Opt-in (`RUN_DB_TESTS`); seeds and removes its own probe rows.
 */
import { sql } from 'drizzle-orm'
import type { Pool as PgPool } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const ID = {
  noWorks: 999_012_101,
  adultAnimeOnly: 999_012_102,
  adultMangaOnly: 999_012_103,
  adultAnimeSafeManga: 999_012_104,
  safeAnime: 999_012_105,
}
const SAFE_ANIME = 999_012_111
const ADULT_ANIME = 999_012_112
const SAFE_MANGA = 999_012_121
const ADULT_MANGA = 999_012_122

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('character parental floor (integration)', () => {
  let pool: PgPool
  let visible: (form: 'row' | 'set') => Promise<number[]>

  beforeAll(async () => {
    await import('dotenv/config')
    const { db } = await import('@db/client')
    const { character } = await import('@db/schemas/character')
    const { safeCharacterSql, safeCharacterIdSql } = await import(
      '@people/repositories/shared/safe-character'
    )
    const probes = sql.join(
      Object.values(ID).map((id) => sql`${id}`),
      sql`, `
    )
    visible = async (form) => {
      const floor =
        form === 'row' ? safeCharacterSql() : safeCharacterIdSql(sql`c.mal_id`)
      const { rows } = await db.execute(
        form === 'row'
          ? sql`SELECT ${character.malId} AS id FROM character
              WHERE ${character.malId} IN (${probes}) AND ${floor}`
          : sql`SELECT c.mal_id AS id FROM character c
              WHERE c.mal_id IN (${probes}) AND ${floor}`
      )
      return (rows as { id: number }[]).map((row) => row.id).sort()
    }
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    const q = (text: string, values: unknown[] = []) => pool.query(text, values)
    await q(
      `INSERT INTO character (mal_id, name) SELECT x, 'Qfloor ' || x
       FROM unnest($1::int[]) x ON CONFLICT DO NOTHING`,
      [Object.values(ID)]
    )
    await q(
      `INSERT INTO anime (mal_id, title, type, rating) VALUES
       ($1,'Qfloor Safe','TV','PG-13 - Teens 13 or older'),
       ($2,'Qfloor Adult','TV','Rx - Hentai') ON CONFLICT DO NOTHING`,
      [SAFE_ANIME, ADULT_ANIME]
    )
    await q(
      `INSERT INTO manga (mal_id, title, type, is_adult) VALUES
       ($1,'Qfloor Safe Manga','manga',false),
       ($2,'Qfloor Adult Manga','manga',true) ON CONFLICT DO NOTHING`,
      [SAFE_MANGA, ADULT_MANGA]
    )
    await q(
      `INSERT INTO anime_character (anime_id, character_id, role) VALUES
       ($1,$3,'Main'),($2,$4,'Main'),($2,$5,'Main') ON CONFLICT DO NOTHING`,
      [
        SAFE_ANIME,
        ADULT_ANIME,
        ID.safeAnime,
        ID.adultAnimeOnly,
        ID.adultAnimeSafeManga,
      ]
    )
    await q(
      `INSERT INTO manga_character (manga_id, character_id, role) VALUES
       ($1,$3,'Main'),($2,$4,'Main') ON CONFLICT DO NOTHING`,
      [SAFE_MANGA, ADULT_MANGA, ID.adultAnimeSafeManga, ID.adultMangaOnly]
    )
  })

  afterAll(async () => {
    await pool.query('DELETE FROM anime WHERE mal_id = ANY($1)', [
      [SAFE_ANIME, ADULT_ANIME],
    ])
    await pool.query('DELETE FROM manga WHERE mal_id = ANY($1)', [
      [SAFE_MANGA, ADULT_MANGA],
    ])
    await pool.query('DELETE FROM character WHERE mal_id = ANY($1)', [
      Object.values(ID),
    ])
    await pool.end()
  })

  const expected = [ID.noWorks, ID.adultAnimeSafeManga, ID.safeAnime].sort()

  it('hides a character whose only works are adult anime or adult manga', async () => {
    expect(await visible('row')).toEqual(expected)
  })

  it('gives no quick-search preview to a hidden character', async () => {
    const { searchPreviewRepository } = await import(
      '@search/repositories/search-preview'
    )
    expect(
      await searchPreviewRepository.getPreviewRow(
        'characters',
        ID.adultMangaOnly
      )
    ).toBeUndefined()
    expect(
      await searchPreviewRepository.getPreviewRow('characters', ID.noWorks)
    ).toBeDefined()
  })

  it('answers the same through the set-based form', async () => {
    expect(await visible('set')).toEqual(expected)
  })
})
