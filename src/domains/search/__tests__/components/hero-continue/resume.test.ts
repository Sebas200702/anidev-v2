// @vitest-environment happy-dom
/**
 * Where the hero button of an anime or manga continues from.
 *
 * @module domains/search/__tests__/components/hero-continue/resume
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const loadClientShell = vi.fn()
vi.mock('@utils/client-session', () => ({
  loadClientShell: () => loadClientShell(),
  readCachedShell: () => null,
}))
const readLocalAnime = vi.fn()
const readLocalManga = vi.fn()
vi.mock('@search/components/continue-shelf/local', () => ({
  readLocalAnime: () => readLocalAnime(),
  readLocalManga: () => readLocalManga(),
}))
const fetchEpisodeStill = vi.fn()
vi.mock('@search/components/continue-shelf/episode-still', () => ({
  fetchEpisodeStill: (...args: unknown[]) => fetchEpisodeStill(...args),
}))
const fetchAccount = vi.fn()
vi.mock('@search/components/continue-shelf/account', () => ({
  fetchAccount: () => fetchAccount(),
}))

const { loadAnimeResume, loadMangaResume } = await import(
  '@search/components/hero-continue'
)

const rows = (...data: object[]) =>
  vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data }) })

const local = (number: number, seconds: number, updatedAt: number) => ({
  malId: 1,
  number,
  seconds,
  duration: 100,
  updatedAt,
})

beforeEach(() => {
  vi.clearAllMocks()
  loadClientShell.mockResolvedValue({ user: null })
  readLocalAnime.mockReturnValue([])
  readLocalManga.mockReturnValue([])
  fetchAccount.mockResolvedValue({ items: [], dismissed: [] })
})

describe('loadAnimeResume', () => {
  it('has nothing to continue without progress', async () => {
    expect(await loadAnimeResume(1, rows())).toBeNull()
  })

  it('continues the episode saved on this device, with its share', async () => {
    readLocalAnime.mockReturnValue([local(5, 60, 10)])
    const fetchImpl = rows()
    expect(await loadAnimeResume(1, fetchImpl)).toEqual({
      number: 5,
      share: 0.6,
    })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('prefers the newer account entry when signed in', async () => {
    loadClientShell.mockResolvedValue({ user: { id: 'u' } })
    readLocalAnime.mockReturnValue([local(2, 10, 10)])
    const fetchImpl = rows({
      episodeNumber: 7,
      progressSeconds: 25,
      durationSeconds: 100,
      completed: false,
      updatedAt: '2026-01-01T00:00:00Z',
    })
    expect(await loadAnimeResume(1, fetchImpl)).toEqual({
      number: 7,
      share: 0.25,
    })
  })

  it('moves to the next episode after a finished one, if there is one', async () => {
    readLocalAnime.mockReturnValue([local(5, 100, 10)])
    fetchEpisodeStill.mockResolvedValueOnce({ id: 6 })
    expect(await loadAnimeResume(1, rows())).toEqual({ number: 6, share: 0 })
    fetchEpisodeStill.mockResolvedValueOnce(null)
    expect(await loadAnimeResume(1, rows())).toBeNull()
  })
})

describe('loadMangaResume', () => {
  const entry = { mangaId: 2, chapterId: '40', chapterNumber: 4, updatedAt: 10 }

  it('takes the page share of the chapter saved on this device', async () => {
    readLocalManga.mockReturnValue([{ ...entry, page: 11, pageCount: 20 }])
    expect(await loadMangaResume(2, rows())).toEqual({
      chapterId: '40',
      chapterNumber: 4,
      share: 0.6,
      account: undefined,
    })
  })

  it('takes the account chapter when it is newer', async () => {
    loadClientShell.mockResolvedValue({ user: { id: 'u' } })
    const item = {
      kind: 'manga',
      mangaId: 2,
      chapterId: '50',
      chapterNumber: 5,
      page: 0,
      pageCount: 0,
      updatedAt: '2026-01-01T00:00:00Z',
    }
    fetchAccount.mockResolvedValue({ items: [item], dismissed: [] })
    readLocalManga.mockReturnValue([{ ...entry, page: 1, pageCount: 20 }])
    expect(await loadMangaResume(2, rows())).toEqual({
      chapterId: '50',
      chapterNumber: 5,
      share: 0,
      account: item,
    })
  })

  it('has nothing for another manga', async () => {
    readLocalManga.mockReturnValue([{ ...entry, page: 1, pageCount: 20 }])
    expect(await loadMangaResume(3, rows())).toBeNull()
  })
})

describe('loadAnimeResume before the next episode airs', () => {
  const release = (airsAt: string) => ({
    id: 6,
    release: { airsAt, isEstimated: true, isDayKnown: true },
  })

  it('has nothing to continue until it airs', async () => {
    readLocalAnime.mockReturnValue([local(5, 100, 10)])
    fetchEpisodeStill.mockResolvedValueOnce(release('2999-01-01T00:00:00Z'))
    expect(await loadAnimeResume(1, rows())).toBeNull()
  })

  it('continues with it once aired', async () => {
    readLocalAnime.mockReturnValue([local(5, 100, 10)])
    fetchEpisodeStill.mockResolvedValueOnce(release('2020-01-01T00:00:00Z'))
    expect(await loadAnimeResume(1, rows())).toEqual({ number: 6, share: 0 })
  })
})
