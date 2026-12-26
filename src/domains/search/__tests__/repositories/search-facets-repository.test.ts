/**
 * Unit tests for {@link searchFacetsRepository}: vocabularies, producer
 * names, popular genres and catalog-wide facet counts.
 *
 * @module domains/search/__tests__/repositories/search-facets-repository
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import type { SQL } from 'drizzle-orm'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
}))

const { execute, select, from } = vi.hoisted(() => {
  const from = vi.fn()
  return { execute: vi.fn(), from, select: vi.fn(() => ({ from })) }
})
vi.mock('@db/client', () => ({ db: { execute, select } }))

const { searchFacetsRepository: repo } = await import(
  '@search/repositories/search-facets'
)
const { PgDialect } = await import('drizzle-orm/pg-core')

const lastQuery = () =>
  new PgDialect().sqlToQuery(execute.mock.calls.at(-1)?.[0] as SQL)
const boom = new Error('boom')

describe('searchFacetsRepository', () => {
  beforeEach(() => {
    execute.mockReset()
    from.mockReset()
  })

  it.each([
    ['listGenreNames', '[LIST_SEARCH_GENRES]'],
    ['listDemographicNames', '[LIST_SEARCH_DEMOGRAPHICS]'],
  ] as const)('%s maps rows to names or throws %s', async (method, tag) => {
    from.mockResolvedValueOnce([{ name: 'Action' }, { name: 'Drama' }])
    await expect(repo[method]()).resolves.toEqual(['Action', 'Drama'])

    from.mockRejectedValueOnce(boom)
    const error = await repo[method]().catch((caught) => caught)
    expect(error).toBeInstanceOf(InfraError)
    expect(error.message).toContain(tag)
  })

  it('skips the query when no producer id is given', async () => {
    await expect(repo.listProducerNames([], 'studio')).resolves.toEqual(
      new Map()
    )
    expect(execute).not.toHaveBeenCalled()
  })

  it.each([
    ['studio', 'WHERE NOT ct.is_magazine'],
    ['magazine', 'ct.is_magazine OR NOT ct.has_magazine'],
  ] as const)('reads %s names keyed by numeric id', async (kind, table) => {
    execute.mockResolvedValueOnce({
      rows: [{ producer_id: '11', title: 'Madhouse' }],
    })

    const names = await repo.listProducerNames([11, 12], kind)

    expect(names).toEqual(new Map([[11, 'Madhouse']]))
    const { sql, params } = lastQuery()
    expect(sql).toContain('DISTINCT ON (producer_id)')
    expect(sql).toContain(table)
    expect(params).toEqual(expect.arrayContaining([11, 12]))
  })

  it('tags producer name failures', async () => {
    execute.mockRejectedValueOnce(boom)
    await expect(repo.listProducerNames([1], 'magazine')).rejects.toThrow(
      '[LIST_SEARCH_PRODUCER_NAMES]'
    )
  })

  it('lists popular genres with numeric counts, excluding names', async () => {
    execute.mockResolvedValueOnce({ rows: [{ name: 'Action', count: '42' }] })

    await expect(repo.listPopularGenres(5, ['Hentai'])).resolves.toEqual([
      { name: 'Action', count: 42 },
    ])
    const { sql, params } = lastQuery()
    expect(sql).toContain('NOT IN')
    expect(params).toEqual(['Hentai', 5])
  })

  it('lists popular genres without a filter when nothing is excluded', async () => {
    execute.mockResolvedValueOnce({ rows: [] })

    await expect(repo.listPopularGenres(3, [])).resolves.toEqual([])
    expect(lastQuery().sql).not.toContain('NOT IN')

    execute.mockRejectedValueOnce(boom)
    await expect(repo.listPopularGenres(3, [])).rejects.toThrow(
      '[LIST_SEARCH_POPULAR_GENRES]'
    )
  })

  it('groups facet counts by field and value', async () => {
    execute.mockResolvedValueOnce({
      rows: [
        { f: 'format', v: 'TV', n: '10' },
        { f: 'format', v: 'Movie', n: '2' },
        { f: 'genre', v: 'Action', n: '7' },
      ],
    })

    await expect(repo.countTitleFacets('manga')).resolves.toEqual({
      format: { TV: 10, Movie: 2 },
      genre: { Action: 7 },
    })
    const { sql } = lastQuery()
    expect(sql).toContain('manga_genre')
    expect(sql).toContain('manga_demographic')
  })

  it('returns empty counts and tags facet count failures', async () => {
    execute.mockResolvedValueOnce({ rows: [] })
    await expect(repo.countTitleFacets('anime')).resolves.toEqual({})

    execute.mockRejectedValueOnce(boom)
    await expect(repo.countTitleFacets('anime')).rejects.toThrow(
      '[COUNT_SEARCH_TITLE_FACETS]'
    )
  })
})

describe('countTitleFacets restricted to candidates (S27)', () => {
  it('counts within the candidate ids under the safe floor', async () => {
    execute.mockResolvedValueOnce({ rows: [{ f: 'format', v: 'TV', n: '2' }] })
    await expect(repo.countTitleFacets('anime', [5, 9])).resolves.toEqual({
      format: { TV: 2 },
    })
    const { sql, params } = lastQuery()
    expect(sql).toContain('mal_id IN')
    expect(sql).toContain('is_adult')
    expect(params).toEqual(expect.arrayContaining([5, 9]))
  })

  it('leaves the catalog-wide query untouched without candidates', async () => {
    execute.mockResolvedValueOnce({ rows: [] })
    await repo.countTitleFacets('anime')
    expect(lastQuery().sql).not.toContain('is_adult')
    expect(lastQuery().params).toEqual([])
  })
})

describe('countTitleFacets reader groups', () => {
  it('counts manga demographics from links or genres', async () => {
    execute.mockResolvedValueOnce({ rows: [] })
    await repo.countTitleFacets('manga')
    const { sql } = lastQuery()
    expect(sql).toContain('FROM manga_demographic')
    expect(sql).toMatch(
      /UNION\s+SELECT \w+\.manga_id, \w+\.name\s+FROM manga_genre/
    )
  })

  it('keeps the anime facet SQL unchanged', async () => {
    execute.mockResolvedValueOnce({ rows: [] })
    await repo.countTitleFacets('anime')
    expect(lastQuery().sql.replace(/\s+/g, ' ')).toBe(
      "SELECT 'format' AS f, type AS v, count(*) AS n FROM anime " +
        'WHERE type IS NOT NULL GROUP BY type ' +
        "UNION ALL SELECT 'status', status, count(*) FROM anime " +
        'WHERE status IS NOT NULL GROUP BY status ' +
        "UNION ALL SELECT 'genre', g.name, count(DISTINCT x.anime_id) " +
        'FROM anime_genre x JOIN genre g ON g.mal_id = x.genre_id ' +
        'GROUP BY g.name ' +
        "UNION ALL SELECT 'demo', d.name, count(DISTINCT x.anime_id) " +
        'FROM anime_demographic x JOIN demographic d ' +
        'ON d.mal_id = x.demographic_id GROUP BY d.name'
    )
  })
})
