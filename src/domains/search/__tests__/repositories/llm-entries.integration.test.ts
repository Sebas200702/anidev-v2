/**
 * Integration test of the S23 entry resolution against a real Postgres: an
 * identification with season 2 resolves to the sequel entry; a franchise-only
 * one is the grouped list.
 *
 * @remarks
 * Opt-in via `RUN_DB_TESTS`. Inserts two throwaway anime (ids >= 990_200_000)
 * and one relation, and removes them afterwards, so it needs no dev data.
 *
 * Run: `RUN_DB_TESTS=1 bun x vitest run llm-entries.integration`
 */
import type { Pool as PoolType } from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const enabled = !!process.env.RUN_DB_TESTS

const TITLE = 'Zq Integration Clover'
const SEASON_ONE = 990_200_001
const SEASON_TWO = 990_200_002
const ROWS = [SEASON_ONE, SEASON_TWO]

describe.skipIf(!enabled)('resolveEntries (integration)', () => {
  let pool: PoolType

  beforeAll(async () => {
    await import('dotenv/config')
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
    await pool.query('delete from anime where mal_id = any($1)', [ROWS])
    await pool.query(
      `insert into anime (mal_id, title, type, year, season, is_adult) values
         ($1,$3,'TV',2017,'fall',false),
         ($2,$4,'TV',2026,'winter',false)`,
      [SEASON_ONE, SEASON_TWO, TITLE, `${TITLE} 2nd Season`]
    )
    await pool.query(
      `insert into anime_relation (anime_id, relation_type, related_anime_id) values ($1,'Sequel',$2)`,
      [SEASON_ONE, SEASON_TWO]
    )
  })

  afterAll(async () => {
    await pool.query('delete from anime where mal_id = any($1)', [ROWS])
    await pool.end()
  })

  const id = (over: Record<string, unknown>) => ({
    titleRomaji: TITLE,
    titleEnglish: null,
    titleNative: null,
    seasonOrYear: null,
    franchise: TITLE,
    confidence: 0.9,
    entryCertainty: 'franchise_only' as const,
    ...over,
  })

  async function load() {
    const { resolveEntries } = await import(
      '@search/services/image-search/entry-resolve'
    )
    const { defaultEntryProviders } = await import(
      '@search/services/image-search/entry-providers'
    )
    const { imageSearchRepository } = await import(
      '@search/repositories/image-search'
    )
    const rows = await imageSearchRepository.findByTitles([TITLE])
    return { resolveEntries, providers: defaultEntryProviders(), rows }
  }

  it('names the 2nd season exactly with the season and year cues', async () => {
    const { resolveEntries, providers, rows } = await load()
    const res = await resolveEntries(
      rows,
      id({
        entryCertainty: 'exact_entry',
        seasonNumber: 2,
        seasonOrYear: 'Winter 2026',
        entryType: 'TV',
      }),
      true,
      providers
    )
    expect(res.confident).toBe(true)
    expect(res.groups[0]?.[0]?.malId).toBe(SEASON_TWO)
  })

  it('returns the franchise group, not confident, when franchise only', async () => {
    const { resolveEntries, providers, rows } = await load()
    const res = await resolveEntries(rows, id({}), true, providers)
    expect(res.confident).toBe(false)
    const ids = res.groups.flat().map((r) => r.malId)
    expect(ids).toEqual(expect.arrayContaining([SEASON_ONE, SEASON_TWO]))
  })
})
