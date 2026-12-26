/**
 * Printed-media page: composition and fault-tolerant relations.
 *
 * @module domains/manga/__tests__/services/manga-page-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', REDIS_URL: 'redis://localhost:6379' },
}))

const m = vi.hoisted(() => ({
  getRelatedCards: vi.fn(),
  getRelationRows: vi.fn(),
  getWorkBackdropUrl: vi.fn(),
  getMangaFullByMalId: vi.fn(),
  wrapStale: vi.fn(),
  classify: vi.fn(),
  getVolumeCovers: vi.fn(),
  getPublication: vi.fn(),
  getMedia: vi.fn(),
  getChain: vi.fn(),
  readingOrder: vi.fn(),
}))

vi.mock('@manga/repositories/manga-chain', () => ({
  mangaChainRepository: { getChain: m.getChain },
}))
vi.mock('@manga/mappers/reading-order', () => ({
  mapReadingOrder: m.readingOrder,
}))
vi.mock('@manga/repositories/manga-catalog', () => ({
  mangaCatalogRepository: {
    getVolumeCovers: m.getVolumeCovers,
    getPublication: m.getPublication,
  },
}))
vi.mock('@media/repositories/manga-media', () => ({
  mangaMediaRepository: { getMediaByMangaId: m.getMedia },
}))

vi.mock('@anime/services/anime-related', () => ({
  animeRelatedService: { getRelatedCards: m.getRelatedCards },
}))
vi.mock('@manga/repositories/manga-related', () => ({
  mangaRelatedRepository: { getRelationRows: m.getRelationRows },
}))
vi.mock('@manga/services/manga-backdrop', () => ({
  mangaBackdropService: { getWorkBackdropUrl: m.getWorkBackdropUrl },
}))
vi.mock('@manga/services/manga-full', () => ({
  mangaFullService: { getMangaFullByMalId: m.getMangaFullByMalId },
}))
vi.mock('@manga/cache/manga-detail', () => ({
  mangaRelatedCache: { wrapStale: m.wrapStale },
}))
vi.mock('@manga/mappers/manga-related', () => ({
  classifyMangaRelations: m.classify,
}))
vi.mock('@manga/mappers/manga-page', () => ({
  mapMangaCharacters: (rows: unknown[]) => ({ characters: rows }),
  mapMangaStaff: (rows: unknown[]) => ({ staff: rows }),
}))

const { mangaPageService } = await import('@manga/services/manga-page')

const full = {
  malId: 9,
  titles: [{ title: 'Berserk' }, { title: 'Berserk JP' }],
  characters: ['c'],
  staff: ['s'],
}

beforeEach(() => {
  vi.resetAllMocks()
  m.getMangaFullByMalId.mockResolvedValue({ value: full, isStale: true })
  m.getWorkBackdropUrl.mockResolvedValue('https://img/bg.jpg')
  m.getVolumeCovers.mockResolvedValue([])
  m.getPublication.mockResolvedValue(undefined)
  m.getMedia.mockResolvedValue([])
})

describe('mangaPageService.getMangaPage', () => {
  it('composes the page and keeps the stale flag of the full payload', async () => {
    const related = {
      relatedAnime: [{ malId: 33 }],
      relatedWorks: [{ title: 'Spin-off' }],
    }
    m.wrapStale.mockResolvedValue({ value: related })

    const page = await mangaPageService.getMangaPage(9)

    expect(page.isStale).toBe(true)
    expect(page.value).toMatchObject({
      full,
      backdropUrl: 'https://img/bg.jpg',
      characters: { characters: ['c'] },
      staff: { staff: ['s'] },
      ...related,
    })
    expect(m.wrapStale.mock.calls[0][0]).toBe(9)
    expect(m.getWorkBackdropUrl).toHaveBeenCalledWith(9, [33])
  })

  it('classifies relations by title and resolves anime cards', async () => {
    m.wrapStale.mockImplementation(
      async (_id: number, compute: () => Promise<unknown>) => ({
        value: await compute(),
      })
    )
    m.getRelationRows.mockResolvedValue(['row'])
    m.getChain.mockResolvedValue({ nodes: ['node'], links: ['link'] })
    m.readingOrder.mockReturnValue(['step'])
    m.classify.mockReturnValue({ animeIds: [1, 2], works: ['work'] })
    m.getRelatedCards.mockResolvedValue([{ malId: 1 }, { malId: 2 }])

    const { value } = await mangaPageService.getMangaPage(9)

    expect(m.getRelationRows).toHaveBeenCalledWith(9)
    expect(m.classify).toHaveBeenCalledWith(['Berserk', 'Berserk JP'], ['row'])
    expect(m.getRelatedCards).toHaveBeenCalledWith([1, 2])
    expect(value.relatedWorks).toEqual(['work'])
    expect(m.readingOrder).toHaveBeenCalledWith(9, ['node'], ['link'])
    expect(value.readingOrder).toEqual(['step'])
    expect(value.relatedAnime).toEqual([{ malId: 1 }, { malId: 2 }])
  })

  it('hides the relations, not the page, when they fail', async () => {
    m.wrapStale.mockRejectedValue(new Error('db down'))

    const { value } = await mangaPageService.getMangaPage(9)

    expect(value.relatedAnime).toEqual([])
    expect(value.relatedWorks).toEqual([])
    expect(value.full).toBe(full)
    expect(m.getWorkBackdropUrl).toHaveBeenCalledWith(9, [])
  })

  it('loads publication and media while the relations are pending', async () => {
    let release: (value: unknown) => void = () => undefined
    m.wrapStale.mockReturnValue(
      new Promise((resolve) => {
        release = resolve
      })
    )

    const pending = mangaPageService.getMangaPage(9)
    await vi.waitFor(() => expect(m.getPublication).toHaveBeenCalledWith(9))
    expect(m.getVolumeCovers).toHaveBeenCalledWith(9)
    expect(m.getWorkBackdropUrl).not.toHaveBeenCalled()

    release({ value: { relatedAnime: [{ malId: 33 }], relatedWorks: [] } })
    await pending
    expect(m.getWorkBackdropUrl).toHaveBeenCalledWith(9, [33])
  })

  it('propagates a failure of the main payload', async () => {
    m.getMangaFullByMalId.mockRejectedValue(new Error('not found'))
    await expect(mangaPageService.getMangaPage(9)).rejects.toThrow('not found')
  })
})

describe('mangaPageService.getReadingOrder', () => {
  it('reads it from the cached relations', async () => {
    m.wrapStale.mockResolvedValue({ value: { readingOrder: ['step'] } })

    await expect(
      mangaPageService.getReadingOrder(full as never)
    ).resolves.toEqual(['step'])
    expect(m.wrapStale.mock.calls[0][0]).toBe(9)
  })

  it('is empty when the relations fail', async () => {
    m.wrapStale.mockRejectedValue(new Error('db down'))

    await expect(
      mangaPageService.getReadingOrder(full as never)
    ).resolves.toEqual([])
  })
})
