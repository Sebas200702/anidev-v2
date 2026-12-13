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
  refreshInBackground: vi.fn(async () => false),
  ensureChapters: vi.fn(async (_id: number, state: unknown) => state),
}))
vi.mock('../../services/manga-full', () => ({
  mangaFullService: { getMangaFullByMalId: mocks.getFull },
}))
vi.mock('../../services/manga-chapters', () => ({
  mangaChaptersService: { list: mocks.list },
}))
vi.mock('../../services/manga-resolve', () => ({
  mangaResolveService: { ensureChapters: mocks.ensureChapters },
}))
vi.mock('../../services/manga-refresh', () => ({
  MANGA_REFRESH_WAIT_MS: 5,
  mangaRefresher: {
    refreshInBackground: mocks.refreshInBackground,
  },
}))

const { resolveMangaPage } = await import('../../utils/resolve-manga-page')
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

  it('refreshes lazily and re-reads once when nothing is stored', async () => {
    mocks.list.mockResolvedValueOnce(empty).mockResolvedValueOnce(filled)
    const result = await resolveMangaPage({ malId: '2', slug: 'berserk' })
    expect(mocks.refreshInBackground).toHaveBeenCalledTimes(1)
    expect(mocks.list).toHaveBeenCalledTimes(2)
    expect(result).toMatchObject({ kind: 'ok', state: filled })
  })

  it('still renders when the first refresh finds nothing', async () => {
    mocks.list.mockResolvedValue(empty)
    const result = await resolveMangaPage({ malId: '2', slug: 'berserk' })
    expect(result).toMatchObject({ kind: 'ok', state: empty })
  })

  it('asks for the wanted language when it is not stored', async () => {
    mocks.list.mockResolvedValue(filled)
    mocks.ensureChapters.mockResolvedValue({ ...filled, pending: true })
    const result = await resolveMangaPage({
      malId: '2',
      slug: 'berserk',
      language: 'es',
    })
    expect(mocks.ensureChapters).toHaveBeenCalledWith(2, filled, 'es')
    expect(result).toMatchObject({ kind: 'ok', state: { pending: true } })
  })
})
