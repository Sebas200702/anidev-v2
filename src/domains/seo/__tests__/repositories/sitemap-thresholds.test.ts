/**
 * Only rows worth indexing are listed: the popularity floor of each family.
 *
 * @module domains/seo/__tests__/repositories/sitemap-thresholds
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PgDialect } from 'drizzle-orm/pg-core'
import {
  captureWhere,
  renderWhere,
} from '@shared/__tests__/helpers/drizzle-capture'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { select, selectDistinct, execute } = vi.hoisted(() => ({
  select: vi.fn(),
  selectDistinct: vi.fn(),
  execute: vi.fn(),
}))
vi.mock('@db/client', () => ({ db: { select, selectDistinct, execute } }))

const { sitemapRepository } = await import('@seo/repositories/sitemap')
const { sitemapEntitiesRepository: repo } = await import(
  '@seo/repositories/sitemap-entities'
)

const lastQuery = () =>
  new PgDialect().sqlToQuery(execute.mock.calls.at(-1)?.[0])

/** Value bound to the placeholder that `pattern` captures in the last query. */
const boundTo = (pattern: RegExp) => {
  const { sql, params } = lastQuery()
  const match = sql.match(pattern)
  return match ? params[Number(match[1]) - 1] : undefined
}

const whereOf = async (read: () => Promise<unknown>, rows: unknown[] = []) => {
  const { chain, wheres } = captureWhere(rows)
  select.mockReturnValue(chain)
  await read()
  return renderWhere(wheres[0] as never)
}

describe('sitemap popularity floors', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists anime with at least 1000 members, counted the same way', async () => {
    const counted = await whereOf(
      () => sitemapRepository.countAnime(),
      [{ value: 1 }]
    )
    const paged = await whereOf(() => sitemapRepository.getAnimePage(0, 10))
    expect(counted.sql).toContain('"anime"."members" >= $')
    expect(counted.sql).toContain('NOT "anime"."is_adult"')
    expect(counted.params).toContain(1000)
    expect(paged).toEqual(counted)
  })

  it('does not put the members floor on genre pages', async () => {
    const { chain, wheres } = captureWhere([])
    selectDistinct.mockReturnValue(chain)
    await sitemapRepository.getGenreNames()
    expect(renderWhere(wheres[0] as never).sql).not.toContain('members')
  })

  it.each([
    ['manga', /members >= \$/, 1000],
    ['character', /favorites >= \$/, 50],
  ] as const)('floors the %s pages and layout', async (name, clause, min) => {
    execute.mockResolvedValue({ rows: [] })
    await repo[name].after(null, 10)
    expect(lastQuery().sql).toMatch(clause)
    expect(lastQuery().params).toContain(min)

    await repo[name].layout(10)
    expect(lastQuery().sql).toMatch(clause)
    expect(lastQuery().params).toContain(min)
  })

  it('floors the music pages and layout on popularity', async () => {
    execute.mockResolvedValue({ rows: [] })
    const floor = /is_safe AND popularity >= \$(\d+)/

    await repo.music.after(null, 10)
    expect(boundTo(floor)).toBe(50000)

    await repo.music.layout(10)
    expect(boundTo(floor)).toBe(50000)
  })

  it('lists artists with 2 safe songs and a popular one', async () => {
    execute.mockResolvedValue({ rows: [] })
    await repo.artist.all()
    const { sql } = lastQuery()

    expect(sql).toContain('ar.merged_into IS NULL')
    expect(sql).toMatch(/ar\.id IN \(\s*SELECT ma\.artist_id/)
    expect(sql).toMatch(/WHERE mu\.is_safe\s+GROUP BY ma\.artist_id/)
    expect(sql).not.toContain('ma.artist_id = ar.id')
    expect(boundTo(/count\(DISTINCT mu\.id\) >= \$(\d+)/)).toBe(2)
    expect(boundTo(/max\(mu\.popularity\) >= \$(\d+)/)).toBe(50000)
  })

  it.each([
    ['studio', 'studio', 3],
    ['magazine', 'serialization', 5],
  ] as const)('floors %s pages on safe credits', async (name, role, min) => {
    execute.mockResolvedValue({ rows: [] })
    await repo[name].all()

    expect(boundTo(/c\.role = \$(\d+) AND/)).toBe(role)
    expect(lastQuery().sql).toMatch(/GROUP BY c\.producer_id\s+HAVING/)
    expect(boundTo(/count\(DISTINCT w\.mal_id\) >= \$(\d+)/)).toBe(min)
  })
})
