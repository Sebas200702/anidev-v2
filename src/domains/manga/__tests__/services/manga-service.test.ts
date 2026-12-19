import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MangaFiltersParams } from '@manga/types'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache/cache-primitives', () =>
  import('@/test-utils/cache-store-mock').then((m) =>
    m.missingCachePrimitives()
  )
)
const { getList, getCount } = await vi.hoisted(async () =>
  (
    await import('@manga/__tests__/helpers/manga-list-mocks')
  ).createMangaListHandles()
)

vi.mock('@manga/repositories/manga-list', async () =>
  (await import('@manga/__tests__/helpers/manga-list-mocks')).mangaListRepoMock(
    {
      getList,
      getCount,
    }
  )
)
vi.mock('@manga/mappers/manga-mapper', async () =>
  (await import('@manga/__tests__/helpers/manga-list-mocks')).mangaMapperMock()
)
import { mangaListService } from '@manga/services/manga-service'

describe('mangaListService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('forces safe parental variant and maps rows', async () => {
    getList.mockResolvedValue([{ malId: 1 }])
    getCount.mockResolvedValue(1)

    const { value } = await mangaListService.getMangaList(
      {} as MangaFiltersParams
    )

    expect(getList).toHaveBeenCalledWith(
      expect.objectContaining({ parentalVariant: 'safe' })
    )
    expect(getCount).toHaveBeenCalledWith(
      expect.objectContaining({ parentalVariant: 'safe' })
    )
    expect(value).toEqual({ list: [{ malId: 1, card: true }], total: 1 })
  })

  it('splits comma-separated filters', async () => {
    getList.mockResolvedValue([])
    getCount.mockResolvedValue(0)
    await mangaListService.getMangaList({
      type: 'manga, novel',
      genre: 'Drama,,Horror',
      status: 'Finished',
    } as MangaFiltersParams)

    const expected = expect.objectContaining({
      type: ['manga', 'novel'],
      genre: ['Drama', 'Horror'],
      status: ['Finished'],
      parentalVariant: 'safe',
    })
    expect(getList).toHaveBeenCalledWith(expected)
    expect(getCount).toHaveBeenCalledWith(expected)
  })

  it('keeps the safe variant when the scope adds a producer', async () => {
    getList.mockResolvedValue([])
    getCount.mockResolvedValue(0)
    await mangaListService.getMangaList({} as MangaFiltersParams, {
      producerId: 9,
    })

    expect(getList).toHaveBeenCalledWith(
      expect.objectContaining({ producerId: 9, parentalVariant: 'safe' })
    )
  })

  it('normalizes comma-separated magazine ids for list and count', async () => {
    getList.mockResolvedValue([])
    getCount.mockResolvedValue(0)
    await mangaListService.getMangaList({
      magazine: '83,1234',
      genre: 'Action',
    } as MangaFiltersParams)

    const expected = expect.objectContaining({
      magazine: [83, 1234],
      genre: ['Action'],
      parentalVariant: 'safe',
    })
    expect(getList).toHaveBeenCalledWith(expected)
    expect(getCount).toHaveBeenCalledWith(expected)
  })

  it('browses without a query: plain filtered list', async () => {
    getList.mockResolvedValue([{ malId: 2 }])
    getCount.mockResolvedValue(1)
    const { value } = await mangaListService.getMangaList({
      page: 1,
      limit: 10,
      magazine: '83',
    } as MangaFiltersParams)

    const [filters] = getList.mock.calls[0] ?? []
    expect(filters.query).toBeUndefined()
    expect(filters.magazine).toEqual([83])
    expect(value).toEqual({ list: [{ malId: 2, card: true }], total: 1 })
  })
})
