/**
 * Integration tests for {@link animeWatchOrderRepository} against a real Postgres.
 *
 * @module domains/anime/__tests__/repositories/anime-watch-order.integration
 * @remarks
 * Opt-in (`RUN_DB_TESTS`), self-seeding in the reserved `999_002_xxx` range.
 * Proves what a mock cannot: the recursive CTE walks sequel/prequel links in
 * both directions, stops on cycles, ignores side stories, applies the
 * parental floor and orders by air date.
 *
 * Run locally: `RUN_DB_TESTS=1 bun run vitest run anime-watch-order.integration`
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Pool as PgPool } from 'pg'

const enabled = !!process.env.RUN_DB_TESTS

// S1 (2012) → S2 (2014) → S2 part 2 (2015) → S3 (2016)
const S1 = 999_002_101
const S2 = 999_002_102
const S2_PART2 = 999_002_103
const S3 = 999_002_104
const SIDE = 999_002_105
const ADULT = 999_002_106
const ALONE = 999_002_107
const IDS = [S1, S2, S2_PART2, S3, SIDE, ADULT, ALONE]

describe.skipIf(!enabled)('anime watch order repository (integration)', () => {
  let pool: PgPool
  let repo: typeof import('@anime/repositories/anime-watch-order')['animeWatchOrderRepository']

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })

    await pool.query(
      `INSERT INTO anime (mal_id, title, type, status, year, season, aired_from, rating)
       VALUES ($1,'WO Season 1','TV','Finished Airing',2012,'fall','2012-10-06',NULL),
              ($3,'WO Part 3 (2nd half)','TV','Finished Airing',2015,'winter','2015-01-10',NULL),
              ($2,'WO Part 3','TV','Finished Airing',2014,'spring','2014-04-05',NULL),
              ($4,'WO Season 4','TV','Finished Airing',2016,'spring','2016-04-02',NULL),
              ($5,'WO Side Story','OVA','Finished Airing',2013,NULL,'2013-01-01',NULL),
              ($6,'WO Adult Sequel','TV','Finished Airing',2017,NULL,'2017-01-01','Rx - Hentai'),
              ($7,'WO Standalone','Movie','Finished Airing',2019,NULL,'2019-01-01',NULL)
       ON CONFLICT (mal_id) DO NOTHING`,
      [S1, S2, S2_PART2, S3, SIDE, ADULT, ALONE]
    )
    // S1↔S2 stored both ways; S2→S2_PART2 and S2_PART2→S3 only one way;
    // S3→S1 "Prequel" closes a cycle; side story and adult sequel hang off S1/S3.
    await pool.query(
      `INSERT INTO anime_relation (anime_id, relation_type, related_anime_id)
       VALUES ($1,'Sequel',$2),($2,'Prequel',$1),
              ($2,'Sequel',$3),
              ($4,'Prequel',$3),
              ($4,'Prequel',$1),
              ($1,'Side Story',$5),
              ($4,'Sequel',$6)
       ON CONFLICT DO NOTHING`,
      [S1, S2, S2_PART2, S3, SIDE, ADULT]
    )

    process.env.LOG_LEVEL ??= 'silent'
    ;({ animeWatchOrderRepository: repo } = await import(
      '@anime/repositories/anime-watch-order'
    ))
  })

  afterAll(async () => {
    if (!pool) return
    await pool.query(
      'DELETE FROM anime_relation WHERE anime_id = ANY($1) OR related_anime_id = ANY($1)',
      [IDS]
    )
    await pool.query('DELETE FROM anime WHERE mal_id = ANY($1)', [IDS])
    await pool.end()
  })

  it('walks the chain from any entry, in airing order, without side stories or adult titles', async () => {
    for (const start of [S1, S2_PART2, S3]) {
      const rows = await repo.getSequelChain(start)
      expect(rows.map(({ malId }) => malId)).toEqual([S1, S2, S2_PART2, S3])
    }
  })

  it('returns the dating columns the mapper labels entries with', async () => {
    const [first] = await repo.getSequelChain(S1)
    expect(first).toMatchObject({
      malId: S1,
      title: 'WO Season 1',
      type: 'TV',
      year: 2012,
      season: 'fall',
    })
    expect(first.airedFrom).not.toBeNull()
  })

  it('returns only the title itself when it has no sequels or prequels', async () => {
    const rows = await repo.getSequelChain(ALONE)
    expect(rows.map(({ malId }) => malId)).toEqual([ALONE])
  })
})
