/**
 * Unit tests for the manga chapters loader and cache-control choice.
 *
 * @module domains/manga/__tests__/utils/resolve-manga-page
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  listCatalog: vi.fn(),
  refreshInBackground: vi.fn(async () => false),
}))
vi.mock('@manga/services/manga-chapters', () => ({
  mangaChaptersService: { list: mocks.list, listCatalog: mocks.listCatalog },
}))
vi.mock('@manga/services/manga-refresh', () => ({
  MANGA_REFRESH_WAIT_MS: 6_000,
  mangaRefresher: {
    refreshInBackground: mocks.refreshInBackground,
  },
}))

const { loadMangaChapters, chaptersCacheControl } = await import(
  '@manga/utils/resolve-manga-page'
)

const full = {
  malId: 2,
  slug: 'berserk',
  title: 'Berserk',
  titles: [
    { title: 'Berserk', type: 'main' },
    { title: 'Berserk: Alt', type: 'synonym' },
  ],
}
const empty = { chapters: [], languages: [], pending: false }
const filled = {
  chapters: [{ id: 1, number: 1, language: 'en', providers: ['mangadex'] }],
  languages: [{ language: 'en', count: 1 }],
  pending: false,
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.listCatalog.mockResolvedValue([])
})

describe('loadMangaChapters', () => {
  it('returns stored chapters and refreshes in the background', async () => {
    mocks.list.mockResolvedValue(filled)
    const result = await loadMangaChapters(full as never, 'en')
    expect(result).toMatchObject(filled)
    expect(mocks.refreshInBackground).toHaveBeenCalledWith({
      malId: 2,
      title: 'Berserk',
      synonyms: ['Berserk: Alt'],
    })
    expect(mocks.list).toHaveBeenCalledTimes(1)
  })

  it('never waits for the refresh when nothing is stored', async () => {
    vi.useFakeTimers()
    try {
      mocks.list.mockResolvedValue(empty)
      mocks.refreshInBackground.mockReturnValue(new Promise(() => undefined))
      const result = await loadMangaChapters(full as never)
      expect(mocks.list).toHaveBeenCalledTimes(1)
      expect(result).toMatchObject({ ...empty, refreshing: true })
    } finally {
      vi.useRealTimers()
    }
  })

  it('lists the catalog chapters while nothing is readable', async () => {
    const catalog = [{ number: 1, title: 'One' }]
    mocks.list.mockResolvedValue(empty)
    mocks.listCatalog.mockResolvedValue(catalog)
    const result = await loadMangaChapters(full as never)
    expect(result).toMatchObject({ refreshing: true, catalog })

    mocks.listCatalog.mockRejectedValue(new Error('down'))
    expect(await loadMangaChapters(full as never)).not.toHaveProperty('catalog')
  })

  it('does not flag refreshing when chapters are stored', async () => {
    mocks.list.mockResolvedValue(filled)
    const result = await loadMangaChapters(full as never)
    expect(result).toMatchObject(filled)
    expect(result).not.toHaveProperty('refreshing')
  })

  it('swallows a rejected background refresh', async () => {
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    mocks.list.mockResolvedValue(empty)
    mocks.refreshInBackground.mockRejectedValue(new Error('scraper down'))
    const result = await loadMangaChapters(full as never)
    await new Promise((done) => setTimeout(done, 10))
    process.off('unhandledRejection', unhandled)
    expect(result).toMatchObject(empty)
    expect(unhandled).not.toHaveBeenCalled()
  })

  it('chooses no-store only for the searching state', () => {
    expect(chaptersCacheControl({ ...empty, refreshing: true })).toBe(
      'private, no-store'
    )
    expect(chaptersCacheControl(filled as never)).toBeUndefined()
  })

  it('still renders when the first refresh finds nothing', async () => {
    mocks.list.mockResolvedValue(empty)
    const result = await loadMangaChapters(full as never)
    expect(result).toMatchObject({ chapters: [] })
  })
})
