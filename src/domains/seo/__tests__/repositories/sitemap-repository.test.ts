import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InfraError } from '@shared/errors/app-error'
import {
  captureWhere,
  renderWhere,
} from '@shared/__tests__/helpers/drizzle-capture'
import {
  chainResolving,
  throwOnQuery,
} from '@shared/__tests__/helpers/drizzle-mock'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { select, selectDistinct } = vi.hoisted(() => ({
  select: vi.fn(),
  selectDistinct: vi.fn(),
}))
vi.mock('@db/client', () => ({ db: { select, selectDistinct } }))

const { sitemapRepository } = await import('@seo/repositories/sitemap')

describe('sitemapRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('counts eligible anime', async () => {
    select.mockReturnValue(chainResolving([{ value: 42 }]))
    expect(await sitemapRepository.countAnime()).toBe(42)
  })

  it('applies the rating and adult-genre floor to the anime count', async () => {
    const { chain, wheres } = captureWhere([{ value: 1 }])
    select.mockReturnValue(chain)

    await sitemapRepository.countAnime()

    const { sql, params } = renderWhere(wheres[0] as never)
    expect(sql).toContain('anime_genre')
    expect(params).toEqual(
      expect.arrayContaining(['Rx - Hentai', 'Hentai', 'Erotica'])
    )
  })

  it('applies the same floor to the anime page', async () => {
    const { chain, wheres } = captureWhere([])
    select.mockReturnValue(chain)

    await sitemapRepository.getAnimePage(0, 10)

    const { sql, params } = renderWhere(wheres[0] as never)
    expect(sql).toContain('anime_genre')
    expect(params).toContain('Rx - Hentai')
  })

  it('returns 0 when the count has no row', async () => {
    select.mockReturnValue(chainResolving([]))
    expect(await sitemapRepository.countAnime()).toBe(0)
  })

  it('returns an anime page', async () => {
    select.mockReturnValue(chainResolving([{ malId: 1, title: 'Bebop' }]))
    expect(await sitemapRepository.getAnimePage(0, 10)).toEqual([
      { malId: 1, title: 'Bebop' },
    ])
  })

  it('maps genre rows to names with a DISTINCT select', async () => {
    selectDistinct.mockReturnValue(chainResolving([{ name: 'Action' }]))
    expect(await sitemapRepository.getGenreNames()).toEqual(['Action'])
    expect(selectDistinct).toHaveBeenCalledTimes(1)
    expect(select).not.toHaveBeenCalled()
  })

  it('wraps database errors', async () => {
    select.mockImplementation(throwOnQuery)
    selectDistinct.mockImplementation(throwOnQuery)
    await expect(sitemapRepository.countAnime()).rejects.toBeInstanceOf(
      InfraError
    )
    await expect(sitemapRepository.getAnimePage(0, 1)).rejects.toBeInstanceOf(
      InfraError
    )
    await expect(sitemapRepository.getGenreNames()).rejects.toBeInstanceOf(
      InfraError
    )
  })
})
