/**
 * Integration: the detail and related filters read `manga.is_adult` and agree
 * with the legacy genre-subquery rule.
 *
 * @module domains/manga/__tests__/repositories/manga-details-adult.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`). Self-sufficient: creates its own works, `Hentai`
 * genre row and relations, and removes only what it created.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'
import { legacySafeManga } from '@anime/__tests__/fixtures/legacy-adult-sql'

const PARENT = 999_007_301
const SAFE = 999_007_302
const ADULT = 999_007_303
const ADULT_GENRE = 999_007_304
const IDS = [PARENT, SAFE, ADULT]

const enabled = !!process.env.RUN_DB_TESTS

describe.skipIf(!enabled)(
  'manga detail adult floor (integration)',
  { timeout: 60_000 },
  () => {
    let pool: PgPool
    let details: (typeof import('@manga/repositories/manga-details'))['mangaDetailsRepository']
    let related: (typeof import('@manga/repositories/manga-related'))['mangaRelatedRepository']

    beforeAll(async () => {
      await import('dotenv/config')
      details = (await import('@manga/repositories/manga-details'))
        .mangaDetailsRepository
      related = (await import('@manga/repositories/manga-related'))
        .mangaRelatedRepository
      const { Pool } = await import('pg')
      pool = new Pool({ connectionString: process.env.DATABASE_URL })

      await pool.query(
        `INSERT INTO manga (mal_id, type, title, status)
         VALUES ($1,'manga','Adult Probe Parent','finished'),
                ($2,'manga','Adult Probe Safe','finished'),
                ($3,'manga','Adult Probe Adult','finished')
         ON CONFLICT (mal_id) DO NOTHING`,
        IDS
      )
      await pool.query(
        `INSERT INTO genre (mal_id, name) VALUES ($1,'Hentai')
         ON CONFLICT (mal_id) DO NOTHING`,
        [ADULT_GENRE]
      )
      await pool.query(
        `INSERT INTO manga_genre (manga_id, genre_id) VALUES ($1,$2)
         ON CONFLICT DO NOTHING`,
        [ADULT, ADULT_GENRE]
      )
      await pool.query(
        `INSERT INTO manga_relation (manga_id, related_manga_id, relation_type)
         VALUES ($1,$2,'Sequel'),($1,$3,'Spin-off') ON CONFLICT DO NOTHING`,
        [PARENT, SAFE, ADULT]
      )
    })

    afterAll(async () => {
      await pool.query('DELETE FROM manga WHERE mal_id = ANY($1)', [IDS])
      await pool.query('DELETE FROM genre WHERE mal_id = $1', [ADULT_GENRE])
      await pool.end()
    })

    it('stores the flag the legacy rule derives from the genres', async () => {
      const { rows } = await pool.query<{ id: number; safe: boolean }>(
        `SELECT m.mal_id AS id, ${legacySafeManga('m')} AS safe
         FROM manga m WHERE m.mal_id = ANY($1) ORDER BY m.mal_id`,
        [IDS]
      )
      expect(rows.map((r) => r.safe)).toEqual([true, true, false])
    })

    it.each(IDS)('detail lookup matches the legacy rule: %i', async (id) => {
      const { rows } = await pool.query<{ id: number }>(
        `SELECT m.mal_id AS id FROM manga m
         WHERE m.mal_id = $1 AND ${legacySafeManga('m')}`,
        [id]
      )
      const row = await details.getManga(id)
      expect(row?.malId ?? null).toBe(rows[0]?.id ?? null)
    })

    it('lists the same related works as the legacy rule', async () => {
      const { rows } = await pool.query<{ id: number }>(
        `SELECT r.related_manga_id AS id FROM manga_relation r
         JOIN manga m ON m.mal_id = r.related_manga_id
         WHERE r.manga_id = $1 AND ${legacySafeManga('m')}
         ORDER BY r.related_manga_id`,
        [PARENT]
      )
      const list = await details.getRelated(PARENT)
      expect(list.map((r) => r.relatedMangaId).sort()).toEqual(
        rows.map((r) => r.id)
      )
      expect(rows.map((r) => r.id)).toEqual([SAFE])
    })

    it('flags related adult works like the legacy rule', async () => {
      const rows = await related.getRelationRows(PARENT)
      const { rows: legacy } = await pool.query<{ id: number; adult: boolean }>(
        `SELECT m.mal_id AS id, NOT ${legacySafeManga('m')} AS adult
         FROM manga m WHERE m.mal_id = ANY($1)`,
        [[SAFE, ADULT]]
      )
      const flags = (list: { id: number; adult: boolean }[]) =>
        Object.fromEntries(list.map((r) => [r.id, r.adult]))
      expect(
        flags(rows.map((r) => ({ id: r.target.malId, adult: r.isAdult })))
      ).toEqual(flags(legacy))
    })
  }
)
