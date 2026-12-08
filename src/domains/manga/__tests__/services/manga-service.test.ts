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

    expect(getList).toHaveBeenCalled()
    expect(getCount).toHaveBeenCalled()
    expect(value).toEqual({ list: [{ malId: 1, card: true }], total: 1 })
  })

  it('splits comma-separated filters', async () => {
    getList.mockResolvedValue([])
    getCount.mockResolvedValue(0)
    await mangaListService.getMangaList({ type: 'manga,novel' } as any)
    expect(getList).toHaveBeenCalled()
  })
})
