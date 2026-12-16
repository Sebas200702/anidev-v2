/**
 * Integration: the stored `character.is_safe` flag against a real Postgres.
 *
 * @module domains/people/__tests__/repositories/character-safe-flag.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Seeds its own rows in a reserved id range and
 * removes them. Covers the equivalence with the legacy set-based floor over
 * the whole table and every trigger path that recomputes the flag.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

const CH = 999_037_001
const CH_B = 999_037_002
const ANIME_SAFE = 999_037_011
const ANIME_ADULT = 999_037_012
const MANGA_SAFE = 999_037_021
const MANGA_ADULT = 999_037_022

describe.skipIf(!enabled)(
  'character.is_safe (integration)',
  { timeout: 60_000 },
  () => {
    let pool: PgPool

    const q = (text: string, values: unknown[] = []) => pool.query(text, values)
    const safe = async (id = CH) =>
      (await q('SELECT is_safe FROM character WHERE mal_id = $1', [id])).rows[0]
        .is_safe as boolean
    const linkAnime = (anime: number, ch = CH) =>
      q(
        `INSERT INTO anime_character (anime_id, character_id, role)
         VALUES ($1, $2, 'Main')`,
        [anime, ch]
      )
    const linkManga = (manga: number, ch = CH) =>
      q(
        `INSERT INTO manga_character (manga_id, character_id, role)
         VALUES ($1, $2, 'Main')`,
        [manga, ch]
      )

    beforeAll(async () => {
      await import('dotenv/config')
      const { Pool } = await import('pg')
      pool = new Pool({ connectionString: process.env.DATABASE_URL })
    })

    afterEach(async () => {
      await q('DELETE FROM anime WHERE mal_id = ANY($1)', [
        [ANIME_SAFE, ANIME_ADULT],
      ])
      await q('DELETE FROM manga WHERE mal_id = ANY($1)', [
        [MANGA_SAFE, MANGA_ADULT],
      ])
      await q('DELETE FROM character WHERE mal_id = ANY($1)', [[CH, CH_B]])
    })

    afterAll(() => pool.end())

    const seed = async () => {
      await q(
        `INSERT INTO character (mal_id, name) VALUES ($1,'Qsafe A'),($2,'Qsafe B')`,
        [CH, CH_B]
      )
      await q(
        `INSERT INTO anime (mal_id, title, type, rating) VALUES
         ($1,'Qsafe Safe','TV','PG-13 - Teens 13 or older'),
         ($2,'Qsafe Adult','TV','Rx - Hentai')`,
        [ANIME_SAFE, ANIME_ADULT]
      )
      await q(
        `INSERT INTO manga (mal_id, title, type, is_adult) VALUES
         ($1,'Qsafe Manga','manga',false),($2,'Qsafe Adult Manga','manga',true)`,
        [MANGA_SAFE, MANGA_ADULT]
      )
    }

    it('keeps a character with no appearance safe, whatever its name', async () => {
      await seed()
      await q(`UPDATE character SET name = 'Personaje 1' WHERE mal_id = $1`, [
        CH,
      ])
      expect(await safe()).toBe(true)
    })

    it('hides a character whose only appearance is an adult anime', async () => {
      await seed()
      await linkAnime(ANIME_ADULT)
      expect(await safe()).toBe(false)
    })

    it('shows it again once a non-adult appearance is added', async () => {
      await seed()
      await linkAnime(ANIME_ADULT)
      await linkManga(MANGA_SAFE)
      expect(await safe()).toBe(true)
    })

    it('hides a character known only from adult manga', async () => {
      await seed()
      await linkManga(MANGA_ADULT)
      expect(await safe()).toBe(false)
    })

    it('recomputes when its anime flips adult and back', async () => {
      await seed()
      await linkAnime(ANIME_SAFE)
      expect(await safe()).toBe(true)
      await q(`UPDATE anime SET rating = 'Rx - Hentai' WHERE mal_id = $1`, [
        ANIME_SAFE,
      ])
      expect(await safe()).toBe(false)
      await q(`UPDATE anime SET rating = 'PG-13' WHERE mal_id = $1`, [
        ANIME_SAFE,
      ])
      expect(await safe()).toBe(true)
    })

    it('recomputes when its manga flips adult', async () => {
      await seed()
      await linkManga(MANGA_SAFE)
      await q(`UPDATE manga SET is_adult = true WHERE mal_id = $1`, [
        MANGA_SAFE,
      ])
      expect(await safe()).toBe(false)
    })

    it('recomputes when a link is deleted', async () => {
      await seed()
      await linkAnime(ANIME_SAFE)
      await linkManga(MANGA_ADULT)
      expect(await safe()).toBe(true)
      await q('DELETE FROM anime_character WHERE character_id = $1', [CH])
      expect(await safe()).toBe(false)
      await q('DELETE FROM manga_character WHERE character_id = $1', [CH])
      expect(await safe()).toBe(true)
    })

    it('recomputes both characters when a link changes character', async () => {
      await seed()
      await linkAnime(ANIME_ADULT, CH)
      await linkAnime(ANIME_SAFE, CH_B)
      await q(
        `UPDATE anime_character SET character_id = $2 WHERE character_id = $1`,
        [CH, CH_B]
      )
      expect(await safe(CH)).toBe(true)
      expect(await safe(CH_B)).toBe(true)
    })

    it('recomputes when a link changes anime', async () => {
      await seed()
      await linkAnime(ANIME_SAFE)
      await q(`UPDATE anime_character SET anime_id = $2 WHERE anime_id = $1`, [
        ANIME_SAFE,
        ANIME_ADULT,
      ])
      expect(await safe()).toBe(false)
    })

    it('shows the character again when its adult anime is deleted', async () => {
      await seed()
      await linkAnime(ANIME_ADULT)
      expect(await safe()).toBe(false)
      await q('DELETE FROM anime WHERE mal_id = $1', [ANIME_ADULT])
      expect(await safe()).toBe(true)
    })

    it('equals the legacy set-based floor for every character', async () => {
      await seed()
      await linkAnime(ANIME_ADULT)
      await linkAnime(ANIME_SAFE, CH_B)
      await linkManga(MANGA_ADULT, CH_B)
      const { db } = await import('@db/client')
      const { sql } = await import('drizzle-orm')
      const { safeCharacterIdSql } = await import(
        '@people/repositories/shared/safe-character'
      )
      const { rows } = await db.execute(
        sql`SELECT count(*)::int AS n FROM character c
          WHERE c.is_safe IS DISTINCT FROM (${safeCharacterIdSql(sql`c.mal_id`)})`
      )
      expect((rows[0] as { n: number }).n).toBe(0)
    })
  }
)
