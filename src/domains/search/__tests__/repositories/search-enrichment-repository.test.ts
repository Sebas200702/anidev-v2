/**
 * Unit tests for {@link searchEnrichmentRepository}: one batched query per
 * card kind, rows returned as-is, tagged failures.
 *
 * @module domains/search/__tests__/repositories/search-enrichment-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import type { SQL } from 'drizzle-orm'

vi.mock('@config/env', async () =>
  (await import('@search/__tests__/fixtures/execute-db-mocks')).sqlTestEnvMock()
)

const { execute } = await vi.hoisted(async () =>
  (
    await import('@search/__tests__/fixtures/execute-db-mocks')
  ).createExecuteHarness()
)
vi.mock('@db/client', () => ({ db: { execute } }))
vi.mock('@music/repositories/safe-music', async () =>
  (
    await import('@search/__tests__/fixtures/execute-db-mocks')
  ).safeMusicFloorMock()
)

const { searchEnrichmentRepository: repo } = await import(
  '@search/repositories/search-enrichment'
)
const { PgDialect } = await import('drizzle-orm/pg-core')

const lastQuery = () =>
  new PgDialect().sqlToQuery(execute.mock.calls.at(-1)?.[0] as SQL)

const cases = [
  ['getAnime', 'FROM anime a', '[SEARCH_ENRICH_ANIME]'],
  ['getManga', 'FROM manga m', '[SEARCH_ENRICH_MANGA]'],
  ['getCharacters', 'character', '[SEARCH_ENRICH_CHARACTERS]'],
  ['getStaff', 'staff', '[SEARCH_ENRICH_STAFF]'],
  ['getArtists', 'artist', '[SEARCH_ENRICH_ARTISTS]'],
] as const

describe('searchEnrichmentRepository', () => {
  beforeEach(() => execute.mockReset())

  it.each(cases)(
    '%s reads the whole page in one query',
    async (method, from) => {
      const rows = [{ malId: 1 }, { malId: 2 }]
      execute.mockResolvedValueOnce({ rows })

      await expect(repo[method]([1, 2])).resolves.toEqual(rows)

      expect(execute).toHaveBeenCalledTimes(1)
      const { sql, params } = lastQuery()
      expect(sql).toContain(from)
      if (method === 'getAnime' || method === 'getManga') {
        expect(sql).toContain('title_japanese AS "titleJapanese"')
      }
      expect(params).toEqual(expect.arrayContaining([1, 2]))
    }
  )

  it('getCharacters reads no voice actors and no staff', async () => {
    execute.mockResolvedValueOnce({ rows: [] })

    await repo.getCharacters([1])

    const { sql } = lastQuery()
    expect(sql).not.toMatch(/voice|staff/i)
    expect(sql).toContain('"animeTitle"')
  })

  it('getCharacters keeps the role rank, anime count and main anime', async () => {
    execute.mockResolvedValueOnce({ rows: [] })

    await repo.getCharacters([1])

    const { sql } = lastQuery()
    for (const column of [
      'r.rank AS "roleRank"',
      'AS "animeCount"',
      't.mal_id AS "animeMalId"',
      't.title AS "animeTitle"',
    ]) {
      expect(sql).toContain(column)
    }
    expect(sql).toMatch(/count\(DISTINCT mal_id\)/)
    expect(sql).toMatch(/members DESC NULLS LAST/)
  })

  it.each(cases)('%s returns [] when no card has a row', async (method) => {
    execute.mockResolvedValueOnce({ rows: [] })

    await expect(repo[method]([7])).resolves.toEqual([])
  })

  it.each(cases)('%s tags failures', async (method, _from, tag) => {
    execute.mockRejectedValueOnce(new Error('boom'))

    const error = await repo[method]([1]).catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(InfraError)
    expect((error as Error).message).toContain(tag)
  })
})
