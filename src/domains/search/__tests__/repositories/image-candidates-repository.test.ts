/**
 * Unit tests for {@link imageCandidatesRepository}: empty short-circuit,
 * the `mal_id IN` restriction, the parental floor, the candidate order and a
 * real sort, genre id resolution and tagged error wrapping.
 *
 * @module domains/search/__tests__/repositories/image-candidates-repository
 */
import type { AnimeDB } from '@anime/types'
import {
  chainRecording,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'
import { InfraError } from '@shared/errors/app-error'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
  },
}))

const { select } = vi.hoisted(() => ({ select: vi.fn() }))
vi.mock('@db/client', () => ({ db: { select } }))

const { imageCandidatesRepository } = await import(
  '@search/repositories/image-candidates'
)
const { PgDialect } = await import('drizzle-orm/pg-core')
const dialect = new PgDialect()
const toSql = (value: unknown) => dialect.sqlToQuery(value as never)

const base = {
  malIds: [30, 10, 20],
  filters: {} as never,
  byCandidateOrder: true,
  page: 1,
  limit: 24,
}

const mockPage = (rows: unknown[], total: number) => {
  const page = chainRecording(rows)
  const totals = chainRecording([{ count: total }])
  select.mockReturnValueOnce(page.chain).mockReturnValueOnce(totals.chain)
  return page
}

describe('imageCandidatesRepository.list', () => {
  beforeEach(() => vi.clearAllMocks())

  it('short-circuits without candidates', async () => {
    await expect(
      imageCandidatesRepository.list({ ...base, malIds: [] })
    ).resolves.toEqual({ rows: [], total: 0 })
    expect(select).not.toHaveBeenCalled()
  })

  it('restricts to the candidate ids under the safe floor and counts', async () => {
    const rows = [{ malId: 30 }] as AnimeDB[]
    const { calls } = mockPage(rows, 1)
    await expect(imageCandidatesRepository.list(base)).resolves.toEqual({
      rows,
      total: 1,
    })
    const where = toSql(calls.where?.[0])
    expect(where.sql).toContain('"anime"."mal_id" in')
    expect(where.params).toEqual(expect.arrayContaining([30, 10, 20]))
    expect(where.sql).toContain('NOT "anime"."is_adult"')
  })

  it('orders by the position in the candidate list', async () => {
    const { calls } = mockPage([], 0)
    await imageCandidatesRepository.list(base)
    const order = toSql(calls.orderBy?.[0])
    expect(order.sql).toContain('array_position')
    expect(order.params).toEqual(expect.arrayContaining([30, 10, 20]))
  })

  it('applies a real sort and paging when a sort is chosen', async () => {
    const { calls } = mockPage([], 0)
    await imageCandidatesRepository.list({
      ...base,
      filters: { sort: 'year', order: 'desc' } as never,
      byCandidateOrder: false,
      page: 3,
    })
    expect(toSql(calls.orderBy?.[0]).sql).toContain('"anime"."year"')
    expect(calls.limit).toEqual([24])
    expect(calls.offset).toEqual([48])
  })

  it('resolves genre names to ids before filtering', async () => {
    const genres = chainRecording([{ malId: 1 }])
    select.mockReturnValueOnce(genres.chain)
    const { calls } = mockPage([], 0)
    await imageCandidatesRepository.list({
      ...base,
      filters: { genre: ['Action'] } as never,
    })
    expect(genres.calls.where).toBeDefined()
    expect(toSql(calls.where?.[0]).sql).toContain('anime_genre')
  })

  it('wraps database failures in a tagged InfraError', async () => {
    select.mockImplementation(throwOnQuery)
    await expect(imageCandidatesRepository.list(base)).rejects.toBeInstanceOf(
      InfraError
    )
  })
})
