import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache', () =>
  import('@shared/__tests__/helpers/cache-mock').then((m) =>
    m.staleCacheModule()
  )
)
vi.mock('@lib/cache/config', () => ({ CacheTtl: { Stale: 1, Medium: 2 } }))
vi.mock('@manga/cache/manga-list/cache', () => ({
  mangaListCache: { key: () => 'k', get: vi.fn(), set: vi.fn() },
}))
vi.mock('@manga/mappers/manga-mapper', () => ({
  mapMangaCard: (work: any) => ({ malId: work.malId, card: true }),
}))

const { getList, getCount } = vi.hoisted(() => ({
  getList: vi.fn(),
  getCount: vi.fn(),
}))

vi.mock('@manga/repositories/manga-list', () => ({
  mangaListRepository: {
    getMangaList: getList,
    countMangaList: getCount,
  },
}))
import { mangaListService } from '@manga/services/manga-service'

describe('mangaListService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('forces safe parental variant and maps rows', async () => {
    getList.mockResolvedValue([{ malId: 1 }])
    getCount.mockResolvedValue(1)

    const { value } = await mangaListService.getMangaList({} as any)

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
    } as any)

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
    await mangaListService.getMangaList({} as any, { producerId: 9 })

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
    } as any)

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
    } as any)

    const [filters] = getList.mock.calls[0] ?? []
    expect(filters.query).toBeUndefined()
    expect(filters.magazine).toEqual([83])
    expect(value).toEqual({ list: [{ malId: 2, card: true }], total: 1 })
  })
})
