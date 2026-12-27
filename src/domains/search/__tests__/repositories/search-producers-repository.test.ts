/**
 * Tests for {@link searchProducersRepository} and its SQL fragments.
 *
 * @module domains/search/__tests__/repositories/search-producers-repository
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

const {
  searchProducersRepository: repo,
  animeCompanyTitlesSql,
  magazineTitlesSql,
} = await import('@search/repositories/search-producers')
const { PgDialect } = await import('drizzle-orm/pg-core')

const render = (value: unknown) => new PgDialect().sqlToQuery(value as SQL)
const lastSql = () => render(execute.mock.calls.at(-1)?.[0])
const query = { query: 'mappa', page: 2, limit: 10 }

describe('producer title fragments', () => {
  it('classifies a title as magazine when it is a linked serialization', () => {
    for (const fragment of [animeCompanyTitlesSql(), magazineTitlesSql()]) {
      const { sql } = render(fragment)
      expect(sql).toContain('FROM producer_title t')
      expect(sql).toContain('m.serialization = t.title')
    }
  })

  it('splits company titles from magazine titles', () => {
    expect(render(animeCompanyTitlesSql()).sql).toContain(
      'WHERE NOT ct.is_magazine'
    )
    expect(render(magazineTitlesSql()).sql).toContain(
      'WHERE (ct.is_magazine OR NOT ct.has_magazine) AND NOT'
    )
  })
})

describe('searchProducersRepository', () => {
  beforeEach(() => vi.clearAllMocks())

  it('pages anime companies matched on company titles, closest first', async () => {
    const row = {
      malId: 569,
      name: 'MAPPA',
      works: 124,
      established: 'Jun 14, 2011',
      role: 'studio',
    }
    execute.mockResolvedValue({ rows: [row] })

    expect(await repo.getStudios(query)).toEqual([row])
    const { sql, params } = lastSql()
    expect(sql).toContain('FROM anime_producer ap')
    expect(sql).toContain('WHERE NOT ct.is_magazine')
    // manga_producer appears only in the title classification
    expect(sql.match(/manga_producer/g)).toHaveLength(1)
    expect(sql).toContain('search_fold(t.title) LIKE')
    expect(sql).toMatch(
      /ORDER BY rk\.match_tier asc, w\.works desc nulls last, rk\.match_similarity desc, length\(n\.title\) asc, p\.mal_id asc/
    )
    expect(params).toEqual(expect.arrayContaining(['%mappa%', 'mappa', 10]))
  })

  it('pages magazines matched on magazine titles, with their top manga', async () => {
    execute.mockResolvedValue({ rows: [] })

    await repo.getMagazines({ ...query, query: 'lala' })
    const { sql, params } = lastSql()
    expect(sql).toContain('ct.is_magazine OR NOT ct.has_magazine')
    expect(sql).toContain('FROM manga_producer mp')
    expect(sql).not.toContain('anime_producer')
    expect(sql).toContain('members DESC NULLS LAST')
    expect(sql).toMatch(
      /ORDER BY rk\.match_tier asc, w\.works desc nulls last, rk\.match_similarity desc, length\(n\.title\) asc, p\.mal_id asc/
    )
    // Referenced once: inlined, it re-ran the title match per joined row.
    expect(sql).toContain('ranked AS MATERIALIZED (')
    expect(params).toEqual(expect.arrayContaining(['%lala%', 'lala', 10]))
  })

  it('counts the matches (WITH before SELECT) and defaults to 0', async () => {
    execute.mockResolvedValue({ rows: [{ total: 3 }] })
    expect(await repo.countStudios(query)).toBe(3)
    expect(lastSql().sql).toMatch(/^\s*WITH[\s\S]*SELECT count\(\*\)/)
    expect(await repo.countMagazines(query)).toBe(3)
    execute.mockResolvedValue({ rows: [] })
    expect(await repo.countStudios(query)).toBe(0)
  })

  it('looks up the top manga only for the rows of the page', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.getMagazines({ page: 1, limit: 10 })
    expect(lastSql().sql).toMatch(/\) page\s+LEFT JOIN LATERAL/)
    expect(lastSql().sql).toContain('ORDER BY page.position')
    await repo.countMagazines({ page: 1, limit: 10 })
    expect(lastSql().sql).not.toContain('LATERAL')
  })

  it('wraps database failures in an InfraError', async () => {
    execute.mockRejectedValue(new Error('down'))
    await expect(repo.getStudios(query)).rejects.toThrow(InfraError)
    await expect(repo.countStudios(query)).rejects.toThrow(InfraError)
    await expect(repo.getMagazines(query)).rejects.toThrow(InfraError)
  })
})
