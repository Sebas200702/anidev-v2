/**
 * Integration tests for the character search ranking against a real
 * Postgres.
 *
 * @module domains/people/__tests__/repositories/character-search.integration
 * @remarks Opt-in (`RUN_DB_TESTS`); seeds and removes its own probe rows.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const ID = {
  exact: 999_009_101,
  word: 999_009_102,
  prefix: 999_009_103,
  contains: 999_009_104,
  animeCast: 999_009_105,
  mangaCast: 999_009_106,
  reversed: 999_009_107,
  substring: 999_009_108,
  wholeWords: 999_009_109,
}
const SYNTHETIC_ID = 1_999_009_101
const ANIME_ID = 999_009_111
const MANGA_ID = 999_009_121

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)('character search ranking (integration)', () => {
  let pool: PgPool
  let search: (typeof import('@people/repositories/character-search'))['characterSearchRepository']
  const findIds = async (query: string) =>
    (await search.search({ query, page: 1, limit: 20 })).map((row) => row.malId)

  beforeAll(async () => {
    await import('dotenv/config')
    search = (await import('@people/repositories/character-search'))
      .characterSearchRepository
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query(
      `INSERT INTO character (mal_id, name) VALUES
       ($1,'Qzkappa'),($2,'Qzkappa, Lune'),($3,'Qzkappaxo Probe'),
       ($4,'Moqzkappa'),($5,'Wyrd Anime Probe'),($6,'Wyrd Manga Probe'),
       ($7,'Vexil, Orrin'),($8,'Qzkappastoryfan'),($9,'Qzkappa Story Lune')
       ON CONFLICT (mal_id) DO UPDATE SET name = EXCLUDED.name`,
      Object.values(ID)
    )
    await pool.query(
      `INSERT INTO character (mal_id, name) VALUES ($1,'Qzkappa')
       ON CONFLICT (mal_id) DO UPDATE SET name = EXCLUDED.name`,
      [SYNTHETIC_ID]
    )
    await pool.query(
      `INSERT INTO anime (mal_id, title, type, rating, members)
       VALUES ($1,'Qzkappa Story','TV','PG-13 - Teens 13 or older',10)
       ON CONFLICT (mal_id) DO NOTHING`,
      [ANIME_ID]
    )
    await pool.query(
      `INSERT INTO manga (mal_id, type, title) VALUES ($1,'manga','Brindle Saga')
       ON CONFLICT (mal_id) DO NOTHING`,
      [MANGA_ID]
    )
    await pool.query(
      `INSERT INTO anime_character (anime_id, character_id, role)
       VALUES ($1,$2,'Main'),($1,$3,'Main') ON CONFLICT DO NOTHING`,
      [ANIME_ID, ID.animeCast, SYNTHETIC_ID]
    )
    await pool.query(
      `INSERT INTO manga_character (manga_id, character_id, role)
       VALUES ($1,$2,'Main') ON CONFLICT DO NOTHING`,
      [MANGA_ID, ID.mangaCast]
    )
  })

  afterAll(async () => {
    await pool.query('DELETE FROM anime WHERE mal_id = $1', [ANIME_ID])
    await pool.query('DELETE FROM manga WHERE mal_id = $1', [MANGA_ID])
    await pool.query('DELETE FROM character WHERE mal_id = ANY($1)', [
      [...Object.values(ID), SYNTHETIC_ID],
    ])
    await pool.end()
  })

  it('ranks exact name, whole word, word prefix, substring, then cast', async () => {
    const ids = await findIds('qzkappa')
    const order = [ID.exact, ID.word, ID.prefix, ID.contains, ID.animeCast]
    expect(ids.filter((id) => order.includes(id))).toEqual(order)
  })

  it('matches a "Family, Given" name in any word order', async () => {
    for (const query of ['orrin vexil', 'vexil orrin', 'Vexil, Orrin']) {
      expect(await findIds(query)).toContain(ID.reversed)
    }
  })

  it('finds the cast of a manga by its title', async () => {
    expect(await findIds('brindle saga')).toContain(ID.mangaCast)
  })

  it('ranks the cast of an exactly matching title above a substring name', async () => {
    const ids = await findIds('qzkappa story')
    expect(ids.indexOf(ID.animeCast)).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf(ID.substring)).toBeGreaterThan(ids.indexOf(ID.animeCast))
  })

  it('keeps one- and two-letter words to word starts', async () => {
    const ids = await findIds('qz')
    expect(ids).toContain(ID.exact)
    expect(ids).not.toContain(ID.contains)
  })

  it('puts a synthetic AniList twin after the MAL record of the same tier', async () => {
    const ids = await findIds('qzkappa')
    expect(ids.indexOf(SYNTHETIC_ID)).toBeGreaterThan(ids.indexOf(ID.exact))
    expect(ids.indexOf(SYNTHETIC_ID)).toBeLessThan(ids.indexOf(ID.word))
  })

  it('keeps a whole-word name above the cast of an exact title', async () => {
    const ids = await findIds('qzkappa story')
    expect(ids.indexOf(ID.wholeWords)).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf(ID.animeCast)).toBeGreaterThan(
      ids.indexOf(ID.wholeWords)
    )
  })
})
