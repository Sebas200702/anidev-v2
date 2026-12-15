/**
 * Unit tests for {@link imageSearchRepository}: empty short-circuits,
 * AniList ID order preservation, exact title matching, multi-title trigram fallback,
 * parental floor, and tagged error wrapping.
 *
 * @module domains/search/__tests__/repositories/image-search-repository
 */
import type { AnimeDB } from '@anime/types'
import {
  chainRecording,
  chainResolving,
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

const { imageSearchRepository } = await import(
  '@search/repositories/image-search'
)
const { PgDialect } = await import('drizzle-orm/pg-core')

const makeAnime = (malId: number, title: string): AnimeDB =>
  ({ malId, title }) as AnimeDB

describe('imageSearchRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('findByAnilistIds', () => {
    it('short-circuits on empty input without calling DB', async () => {
      await expect(imageSearchRepository.findByAnilistIds([])).resolves.toEqual(
        []
      )
      expect(select).not.toHaveBeenCalled()
    })

    it('filters via animeExternalIds and preserves input anilistIds order', async () => {
      const first = makeAnime(1, 'Cowboy Bebop')
      const second = makeAnime(5114, 'Fullmetal Alchemist: Brotherhood')
      const { chain, calls } = chainRecording([
        { anime: second, anilistId: 5114 },
        { anime: first, anilistId: 1 },
      ])
      select.mockReturnValueOnce(chain)

      const result = await imageSearchRepository.findByAnilistIds([
        1, 999999, 5114,
      ])

      expect(select).toHaveBeenCalledTimes(1)
      expect(result).toEqual([first, second])

      const dialect = new PgDialect()
      const joinSql = dialect.sqlToQuery(calls.innerJoin?.[1] as never).sql
      expect(joinSql).toContain('"anime_external_ids"."anime_id"')
      expect(joinSql).toContain('"anime"."mal_id"')

      const whereQuery = dialect.sqlToQuery(calls.where?.[0] as never)
      expect(whereQuery.sql).toContain('"anime_external_ids"."anilist_id"')
      expect(whereQuery.sql).toContain('"anime"."is_adult"')
      expect(whereQuery.params).toEqual(
        expect.arrayContaining([1, 999999, 5114, false])
      )
    })

    it('wraps database errors with [IMAGE_SEARCH_BY_ANILIST]', async () => {
      select.mockImplementationOnce(throwOnQuery)

      const error = await imageSearchRepository
        .findByAnilistIds([1, 2])
        .catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(InfraError)
      expect((error as Error).message).toContain('[IMAGE_SEARCH_BY_ANILIST]')
    })
  })

  describe('findByTitles', () => {
    it('short-circuits on empty or blank-only titles without calling DB', async () => {
      await expect(imageSearchRepository.findByTitles([])).resolves.toEqual([])
      await expect(
        imageSearchRepository.findByTitles(['  ', '', '\t'])
      ).resolves.toEqual([])
      expect(select).not.toHaveBeenCalled()
    })

    it('returns exact matches without triggering fuzzy fallback', async () => {
      const match = makeAnime(52991, 'Sousou no Frieren')
      const { chain, calls } = chainRecording([match])
      select.mockReturnValueOnce(chain)

      const result = await imageSearchRepository.findByTitles([
        '  葬送のフリーレン  ',
        'Sousou no Frieren',
        '葬送のフリーレン',
      ])

      expect(select).toHaveBeenCalledTimes(1)
      expect(result).toEqual([match])

      const whereSql = new PgDialect().sqlToQuery(calls.where?.[0] as never).sql
      expect(whereSql).toContain('anime_title_synonym')
      expect(whereSql).toContain('"anime"."is_adult"')
    })

    it('fuzzy fallback ranks by trigram similarity over every title', async () => {
      const fallbackMatch = makeAnime(21, 'One Piece')
      const fallbackRecording = chainRecording([fallbackMatch])

      select
        .mockReturnValueOnce(chainResolving([]))
        .mockReturnValueOnce(fallbackRecording.chain)

      const result = await imageSearchRepository.findByTitles(
        ['Shingeki no Kyojn', '進撃の巨人', 'Attack on Titan'],
        5
      )

      expect(select).toHaveBeenCalledTimes(2)
      expect(result).toEqual([fallbackMatch])

      const dialect = new PgDialect()
      const where = dialect.sqlToQuery(
        fallbackRecording.calls.where?.[0] as never
      )
      expect(where.sql).toContain('similarity(')
      expect(where.sql).toContain('title % $')
      expect(where.sql).toContain('title_japanese % $')
      expect(where.sql).toContain('UNION')
      expect(where.sql).toContain('title % $')
      expect(where.sql).not.toContain('ANY(')
      expect(where.sql).toContain('"anime"."is_adult"')
      expect(where.sql).toContain('anime_title_synonym')
      expect(where.params).toEqual(
        expect.arrayContaining([
          'Shingeki no Kyojn',
          '進撃の巨人',
          'Attack on Titan',
          false,
          0.35,
        ])
      )
      const order = dialect.sqlToQuery(
        fallbackRecording.calls.orderBy?.[0] as never
      )
      expect(order.sql).toContain('DESC')
      expect(fallbackRecording.calls.limit?.[0]).toBe(5)
    })

    it('caps candidate titles at 8', async () => {
      const recording = chainRecording([])
      select
        .mockReturnValueOnce(chainResolving([]))
        .mockReturnValueOnce(recording.chain)

      const titles = Array.from({ length: 12 }, (_, i) => `Title ${i}`)
      await imageSearchRepository.findByTitles(titles)

      const params = new PgDialect().sqlToQuery(
        recording.calls.where?.[0] as never
      ).params
      expect(params).toContain('Title 7')
      expect(params).not.toContain('Title 8')
    })

    it('skips fuzzy fallback when every title has length < 2', async () => {
      select.mockReturnValueOnce(chainResolving([]))

      const result = await imageSearchRepository.findByTitles(['K'])

      expect(select).toHaveBeenCalledTimes(1)
      expect(result).toEqual([])
    })

    it('wraps database errors with [IMAGE_SEARCH_BY_TITLES]', async () => {
      select.mockImplementationOnce(throwOnQuery)

      const error = await imageSearchRepository
        .findByTitles(['Frieren'])
        .catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(InfraError)
      expect((error as Error).message).toContain('[IMAGE_SEARCH_BY_TITLES]')
    })
  })
})
