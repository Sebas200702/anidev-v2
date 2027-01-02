/**
 * Unit tests for the manga chapter list service.
 *
 * @module domains/manga/__tests__/services/manga-chapters
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const repo = vi.hoisted(() => ({
  getLanguageSummary: vi.fn(),
  getChapters: vi.fn(),
  getChapterSources: vi.fn(),
}))
vi.mock('@manga/repositories/manga-chapter', () => ({
  mangaChapterRepository: repo,
}))

const catalog = vi.hoisted(() => ({
  getChapters: vi.fn(async (): Promise<unknown[]> => []),
  getWorkLength: vi.fn(async (): Promise<unknown> => undefined),
}))
vi.mock('@manga/repositories/manga-catalog', () => ({
  mangaCatalogRepository: catalog,
}))
vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: (input: { type: string; index?: number }) =>
    `/m/${input.type}${input.index ? `/${input.index}` : ''}`,
}))

const state = vi.hoisted(() => ({
  isMangaPending: vi.fn(async () => false),
}))
vi.mock('@manga/cache/manga-source-state', () => state)

const { mangaChaptersService } = await import('@manga/services/manga-chapters')

const row = (
  id: number,
  number: string,
  provider: string,
  language = 'es-419'
) => ({
  id,
  language,
  number,
  title: null,
  provider,
  pageCount: 20,
  priority: provider === 'mangadex' ? 10 : 20,
})

beforeEach(() => {
  vi.clearAllMocks()
  catalog.getChapters.mockResolvedValue([])
  state.isMangaPending.mockResolvedValue(false)
})

describe('mangaChaptersService.list', () => {
  it('returns an empty list when nothing is stored', async () => {
    repo.getLanguageSummary.mockResolvedValue([])
    const result = await mangaChaptersService.list(13)
    expect(result).toEqual({ chapters: [], languages: [], pending: false })
    expect(repo.getChapters).not.toHaveBeenCalled()
  })

  it('defaults to the language with the most chapters', async () => {
    repo.getLanguageSummary.mockResolvedValue([
      { language: 'en', count: 5 },
      { language: 'es-419', count: 9 },
    ])
    repo.getChapters.mockResolvedValue([])
    const result = await mangaChaptersService.list(13)
    expect(repo.getChapters).toHaveBeenCalledWith(13, 'es-419')
    expect(result.languages).toEqual([
      { language: 'es-419', count: 9 },
      { language: 'en', count: 5 },
    ])
    expect(result.activeLanguage).toBe('es-419')
    expect(result.requestedLanguage).toBeUndefined()
  })

  it('lists the preferred language first and marks it active', async () => {
    repo.getLanguageSummary.mockResolvedValue([
      { language: 'en', count: 50 },
      { language: 'pt-BR', count: 3 },
    ])
    repo.getChapters.mockResolvedValue([])
    const result = await mangaChaptersService.list(13, 'pt-BR')
    expect(result.languages[0]).toEqual({ language: 'pt-BR', count: 3 })
    expect(result.activeLanguage).toBe('pt-BR')
  })

  it('falls back to the best language and reports the missing one', async () => {
    repo.getLanguageSummary.mockResolvedValue([
      { language: 'es', count: 4 },
      { language: 'en', count: 9 },
    ])
    repo.getChapters.mockResolvedValue([])
    const result = await mangaChaptersService.list(13, 'de')
    expect(repo.getChapters).toHaveBeenCalledWith(13, 'en')
    expect(result.activeLanguage).toBe('en')
    expect(result.requestedLanguage).toBe('de')
  })

  it('honors an explicit language that has chapters', async () => {
    repo.getLanguageSummary.mockResolvedValue([
      { language: 'en', count: 5 },
      { language: 'es-419', count: 9 },
    ])
    repo.getChapters.mockResolvedValue([])
    await mangaChaptersService.list(13, 'en')
    expect(repo.getChapters).toHaveBeenCalledWith(13, 'en')
  })

  it('groups sources per chapter, hides refs and orders providers', async () => {
    repo.getLanguageSummary.mockResolvedValue([
      { language: 'es-419', count: 2 },
    ])
    repo.getChapters.mockResolvedValue([
      row(2, '2.00', 'manhwaweb'),
      row(2, '2.00', 'mangadex'),
      row(1, '1.00', 'mangadex'),
    ])
    const { chapters } = await mangaChaptersService.list(13, 'es-419')
    expect(chapters).toEqual([
      {
        id: 2,
        number: 2,
        language: 'es-419',
        title: null,
        pageCount: 20,
        providers: ['mangadex', 'manhwaweb'],
        volume: null,
        publishedAt: null,
        thumbnailUrl: '/m/cover',
      },
      {
        id: 1,
        number: 1,
        language: 'es-419',
        title: null,
        pageCount: 20,
        providers: ['mangadex'],
        volume: null,
        publishedAt: null,
        thumbnailUrl: '/m/cover',
      },
    ])
  })

  it('enriches chapters with the batch catalog: title, volume, date, thumbnail', async () => {
    repo.getLanguageSummary.mockResolvedValue([{ language: 'en', count: 2 }])
    repo.getChapters.mockResolvedValue([
      { ...row(2, '2.00', 'mangadex', 'en'), title: 'Source title' },
      row(1, '1.00', 'mangadex', 'en'),
    ])
    catalog.getChapters.mockResolvedValue([
      {
        number: '1.00',
        volume: '1.00',
        title: 'Dog & Chainsaw',
        titleNative: null,
        publishedAt: '2018-12-03',
        publishedOfficial: true,
      },
      {
        number: '2.00',
        volume: '1.50',
        title: 'Catalog title',
        titleNative: null,
        publishedAt: null,
        publishedOfficial: false,
      },
    ])
    const { chapters } = await mangaChaptersService.list(13, 'en')
    expect(catalog.getChapters).toHaveBeenCalledWith(13)
    expect(
      chapters.map(({ number, title, volume, publishedAt, thumbnailUrl }) => ({
        number,
        title,
        volume,
        publishedAt,
        thumbnailUrl,
      }))
    ).toEqual([
      {
        number: 2,
        title: 'Catalog title',
        volume: 1.5,
        publishedAt: null,
        thumbnailUrl: '/m/cover',
      },
      {
        number: 1,
        title: 'Dog & Chainsaw',
        volume: 1,
        publishedAt: '2018-12-03',
        thumbnailUrl: '/m/volume/1',
      },
    ])
  })

  it('gives a special the catalog does not list the volume of its chapter', async () => {
    const info = {
      title: null,
      titleNative: null,
      publishedAt: null,
      publishedOfficial: false,
    }
    repo.getLanguageSummary.mockResolvedValue([{ language: 'en', count: 1 }])
    repo.getChapters.mockResolvedValue([row(3, '53.60', 'mangadex', 'en')])
    catalog.getChapters.mockResolvedValue([
      { number: '53.00', volume: '6.00', ...info },
      { number: '53.50', volume: null, ...info },
      { number: '54.00', volume: '7.00', ...info },
    ])
    const { chapters } = await mangaChaptersService.list(13, 'en')
    expect(chapters[0]).toMatchObject({
      volume: 6,
      thumbnailUrl: '/m/volume/6',
    })
    const listed = await mangaChaptersService.listCatalog(13)
    expect(listed.map(({ volume }) => volume)).toEqual([7, 6, 6])
  })

  it('leaves out a language whose chapters are all of another work', async () => {
    repo.getLanguageSummary.mockResolvedValue([
      { language: 'fr', count: 50 },
      { language: 'en', count: 1 },
    ])
    repo.getChapters.mockImplementation(async (_id: number, lang: string) =>
      lang === 'en'
        ? [row(1, '1.00', 'mangadex', 'en')]
        : Array.from({ length: 50 }, (_, i) =>
            row(i + 2, `${i + 1}.00`, 'novelcool', 'fr')
          )
    )
    catalog.getWorkLength.mockResolvedValueOnce({
      status: 'finished',
      type: 'one_shot',
      chapters: 1,
    })
    const result = await mangaChaptersService.list(13)
    expect(result.activeLanguage).toBe('en')
    expect(result.languages).toEqual([{ language: 'en', count: 1 }])
  })

  it('reports the pending flag from the shared state', async () => {
    repo.getLanguageSummary.mockResolvedValue([])
    state.isMangaPending.mockResolvedValue(true)
    expect((await mangaChaptersService.list(13)).pending).toBe(true)
  })

  it('delegates the stored chapter lookup to the repository', async () => {
    const sources = { number: '3', language: 'es-419', sources: [] }
    repo.getChapterSources.mockResolvedValue(sources)
    expect(await mangaChaptersService.getChapterSources(13, 99)).toBe(sources)
    expect(repo.getChapterSources).toHaveBeenCalledWith(13, 99)
  })
})
