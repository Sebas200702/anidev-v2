/**
 * Unit tests for the manga page resolver.
 *
 * @module domains/manga/__tests__/utils/resolve-manga-page
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))

const mocks = vi.hoisted(() => ({
  getFull: vi.fn(),
  list: vi.fn(),
  listCatalog: vi.fn(),
  refreshInBackground: vi.fn(async () => false),
}))
vi.mock('../../services/manga-full', () => ({
  mangaFullService: { getMangaFullByMalId: mocks.getFull },
}))
vi.mock('../../services/manga-chapters', () => ({
  mangaChaptersService: { list: mocks.list, listCatalog: mocks.listCatalog },
}))
vi.mock('../../services/manga-refresh', () => ({
  MANGA_REFRESH_WAIT_MS: 6_000,
  mangaRefresher: {
    refreshInBackground: mocks.refreshInBackground,
  },
}))

const { resolveMangaPage, chaptersCacheControl } = await import(
  '../../utils/resolve-manga-page'
)
const { InfraError } = await import('@shared/errors/app-error')
const { ErrorCodes } = await import('@shared/errors/codes')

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
  mocks.getFull.mockResolvedValue({ value: full, isStale: false })
  mocks.listCatalog.mockResolvedValue([])
})

describe('resolveMangaPage', () => {
  it('is not-found for a non numeric id', async () => {
    expect(await resolveMangaPage({ malId: 'abc' })).toEqual({
      kind: 'not-found',
    })
  })

  it('is not-found when the manga does not exist', async () => {
    mocks.getFull.mockRejectedValue(new Error('missing'))
    expect(await resolveMangaPage({ malId: '2', slug: 'x' })).toEqual({
      kind: 'not-found',
    })
  })

  it('degrades on infrastructure failure', async () => {
    mocks.getFull.mockRejectedValue(new InfraError(ErrorCodes.DB_ERROR, 'down'))
    expect(await resolveMangaPage({ malId: '2', slug: 'x' })).toEqual({
      kind: 'degraded',
    })
  })

  it('redirects a stale slug to the canonical url', async () => {
    expect(await resolveMangaPage({ malId: '2', slug: 'old' })).toEqual({
      kind: 'redirect',
      location: '/manga/2/berserk',
    })
  })

  it('returns stored chapters and refreshes in the background', async () => {
    mocks.list.mockResolvedValue(filled)
    const result = await resolveMangaPage({
      malId: '2',
      slug: 'berserk',
      language: 'en',
    })
    expect(result).toMatchObject({ kind: 'ok', state: filled })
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
      const result = await resolveMangaPage({ malId: '2', slug: 'berserk' })
      expect(mocks.list).toHaveBeenCalledTimes(1)
      expect(result).toMatchObject({
        kind: 'ok',
        state: { ...empty, refreshing: true },
      })
    } finally {
      vi.useRealTimers()
    }
  })

  it('lists the catalog chapters while nothing is readable', async () => {
    const catalog = [{ number: 1, title: 'One' }]
    mocks.list.mockResolvedValue(empty)
    mocks.listCatalog.mockResolvedValue(catalog)
    const result = await resolveMangaPage({ malId: '2', slug: 'berserk' })
    expect(result).toMatchObject({ state: { refreshing: true, catalog } })

    mocks.listCatalog.mockRejectedValue(new Error('down'))
    expect(
      await resolveMangaPage({ malId: '2', slug: 'berserk' })
    ).not.toHaveProperty('state.catalog')
  })

  it('does not flag refreshing when chapters are stored', async () => {
    mocks.list.mockResolvedValue(filled)
    const result = await resolveMangaPage({ malId: '2', slug: 'berserk' })
    expect(result).toMatchObject({ kind: 'ok', state: filled })
    expect(result).not.toHaveProperty('state.refreshing')
  })

  it('swallows a rejected background refresh', async () => {
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    mocks.list.mockResolvedValue(empty)
    mocks.refreshInBackground.mockRejectedValue(new Error('scraper down'))
    const result = await resolveMangaPage({ malId: '2', slug: 'berserk' })
    await new Promise((done) => setTimeout(done, 10))
    process.off('unhandledRejection', unhandled)
    expect(result).toMatchObject({ kind: 'ok' })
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
    const result = await resolveMangaPage({ malId: '2', slug: 'berserk' })
    expect(result).toMatchObject({ kind: 'ok', state: { chapters: [] } })
  })
})
