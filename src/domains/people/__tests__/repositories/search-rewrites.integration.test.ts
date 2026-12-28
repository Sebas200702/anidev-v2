/**
 * Integration: the rewritten people queries return the rows of the SQL they
 * replaced, against a real Postgres.
 *
 * @module domains/people/__tests__/repositories/search-rewrites.integration
 * @remarks Opt-in (`RUN_DB_TESTS`); reads only. The legacy statements are
 * built here from the set-based floor and the flat joins.
 */
import { sql, type SQL } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

const load = async () => ({
  db: (await import('@db/client')).db,
  shared: await import('@people/repositories/shared'),
  characters: (await import('@people/repositories/character-search'))
    .characterSearchRepository,
  people: (await import('@people/repositories/person-search'))
    .personSearchRepository,
  voices: await import('@people/repositories/person-voices'),
})

describe.skipIf(!enabled)(
  'people query rewrites (integration)',
  { timeout: 120_000 },
  () => {
    const rowsOf = async (query: SQL) =>
      (await (await load()).db.execute(query)).rows

    it('browses the same characters with the stored floor', async () => {
      const { characters, shared } = await load()
      const floor = sql`name NOT LIKE ${shared.PROVISIONAL_NAME_PATTERN}
        AND ${shared.safeCharacterIdSql(sql`"character".mal_id`)}`
      const legacy = await rowsOf(sql`SELECT mal_id AS "malId", name,
        name_kanji AS "nameKanji", favorites FROM "character" WHERE ${floor}
        ORDER BY favorites DESC NULLS LAST, mal_id LIMIT 24 OFFSET 24`)
      const [total] = await rowsOf(
        sql`SELECT count(*)::int AS total FROM "character" WHERE ${floor}`
      )

      expect(await characters.search({ page: 2, limit: 24 })).toEqual(legacy)
      expect(await characters.count({})).toBe(total?.total)
    })

    it.each([
      { page: 1, limit: 3 },
      { page: 5, limit: 24 },
      { page: 40, limit: 100 },
    ])('browses the same people %j', async ({ page, limit }) => {
      const { people } = await load()
      const legacy = await rowsOf(sql`WITH s AS (
          SELECT staff_id, count(*) AS total FROM (
            SELECT staff_id FROM character_voice_actor
            UNION ALL SELECT staff_id FROM anime_staff) c GROUP BY staff_id)
        SELECT mal_id AS "malId", name, favorites FROM staff
        LEFT JOIN s ON s.staff_id = staff.mal_id
        ORDER BY favorites DESC NULLS LAST, COALESCE(s.total, 0) DESC, mal_id
        LIMIT ${limit} OFFSET ${(page - 1) * limit}`)
      const [total] = await rowsOf(
        sql`SELECT count(*)::int AS total FROM staff`
      )

      expect(await people.search({ page, limit })).toEqual(legacy)
      expect(await people.count({})).toBe(total?.total)
    })

    it.each([undefined, 'Japanese'])(
      'finds the same voice roles (%s)',
      async (language) => {
        const { voices, shared } = await load()
        const [busiest] = await rowsOf(sql`SELECT staff_id AS id
          FROM character_voice_actor
          WHERE ${language ?? null}::text IS NULL OR language = ${language ?? null}
          GROUP BY staff_id
          ORDER BY count(*) DESC, staff_id LIMIT 1`)
        const id = Number(busiest?.id)
        const byLanguage = language
          ? sql`AND cva.language = ${language}`
          : sql``
        const order = sql`ORDER BY character_id, language`
        const legacy = await rowsOf(sql`SELECT cva.character_id, cva.language,
            c.name, c.favorites FROM character_voice_actor cva
          JOIN character c ON c.mal_id = cva.character_id
          WHERE cva.staff_id = ${id} ${byLanguage}
            AND c.name NOT LIKE ${shared.PROVISIONAL_NAME_PATTERN}
            AND EXISTS (SELECT 1 FROM anime_character ac
              JOIN anime a ON a.mal_id = ac.anime_id
              WHERE ac.character_id = cva.character_id AND NOT a.is_adult)
          ${order}`)

        const found = await rowsOf(
          sql`SELECT * FROM (${voices.voicedCharactersSql(id, language)}) v ${order}`
        )
        expect(legacy.length).toBeGreaterThan(0)
        expect(found).toEqual(legacy)
      }
    )
  }
)

/** Reserved ids of the rows the work score cases seed. */
const SEED = { anime: 999_041_001, manga: 999_041_002, cast: 999_041_003 }

describe.skipIf(!enabled)(
  'character work scores (integration)',
  { timeout: 120_000 },
  () => {
    const remove = async () => {
      const { db } = await load()
      await db.execute(sql`DELETE FROM anime WHERE mal_id = ${SEED.anime}`)
      await db.execute(sql`DELETE FROM manga WHERE mal_id = ${SEED.manga}`)
      await db.execute(sql`DELETE FROM character WHERE mal_id = ${SEED.cast}`)
    }

    beforeAll(async () => {
      const { db } = await load()
      await remove()
      await db.execute(sql`INSERT INTO anime (mal_id, title, title_english, type, members)
        VALUES (${SEED.anime}, 'Zyxqör Quest', 'Zyxqor: The Quest', 'TV', 500)`)
      await db.execute(sql`INSERT INTO manga (mal_id, title, members)
        VALUES (${SEED.manga}, 'Zyxqor Quest Gaiden', 900)`)
      await db.execute(sql`INSERT INTO character (mal_id, name)
        VALUES (${SEED.cast}, 'Wubrel Probe')`)
      await db.execute(sql`INSERT INTO anime_character (anime_id, character_id, role)
        VALUES (${SEED.anime}, ${SEED.cast}, 'Supporting')`)
      await db.execute(sql`INSERT INTO manga_character (manga_id, character_id, role)
        VALUES (${SEED.manga}, ${SEED.cast}, 'Main')`)
    })

    afterAll(remove)

    it.each(['zyxqor quest', 'Zyxqör', 'quest gaiden'])(
      'scores %s the same through the id list',
      async (query) => {
        const { db } = await load()
        const { castIdsSql, titleContains, titleContainsIds, workScoresSql } =
          await import('@people/repositories/character-search/ranking')
        const ids = castIdsSql(titleContains(query))
        const scores = async (matches: typeof titleContains) =>
          (
            await db.execute(
              sql`SELECT * FROM (${workScoresSql(ids, matches(query))}) s ORDER BY id`
            )
          ).rows

        const legacy = await scores(titleContains)

        expect(legacy).toContainEqual(
          expect.objectContaining({ id: SEED.cast, main: true })
        )
        expect(await scores(titleContainsIds)).toEqual(legacy)
      }
    )
  }
)
