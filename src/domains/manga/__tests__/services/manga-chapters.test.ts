/**
 * Unit tests for the manga chapter list service.
 *
 * @module domains/manga/__tests__/services/manga-chapters
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const repo = vi.hoisted(() => ({
  getLanguageSummary: vi.fn(),
  getChapters: vi.fn(),
}))
vi.mock('../../repositories/manga-chapter', () => ({
  mangaChapterRepository: repo,
}))

const state = vi.hoisted(() => ({
  isMangaPending: vi.fn(async () => false),
}))
vi.mock('../../cache/manga-source-state', () => state)

const { mangaChaptersService } = await import('../../services/manga-chapters')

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
      { language: 'en', count: 5 },
      { language: 'es-419', count: 9 },
    ])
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
      },
      {
        id: 1,
        number: 1,
        language: 'es-419',
        title: null,
        pageCount: 20,
        providers: ['mangadex'],
      },
    ])
  })

  it('reports the pending flag from the shared state', async () => {
    repo.getLanguageSummary.mockResolvedValue([])
    state.isMangaPending.mockResolvedValue(true)
    expect((await mangaChaptersService.list(13)).pending).toBe(true)
  })
})
