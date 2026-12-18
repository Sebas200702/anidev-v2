/**
 * Unit tests for the guest-progress import: dedupe, clamping, filtering of
 * unknown catalog ids and the absence of list side effects.
 *
 * @module domains/user/__tests__/services/import-local
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const repo = vi.hoisted(() => ({
  findEpisodes: vi.fn(),
  findMangaIds: vi.fn(),
  upsertEpisodes: vi.fn(),
  upsertManga: vi.fn(),
}))
vi.mock('@user/repositories/import-local', () => ({
  importLocalRepository: repo,
}))

const listWrites = vi.hoisted(() => ({
  moveInList: vi.fn(),
  advanceFromProgress: vi.fn(),
}))
vi.mock('@user/services/watch-progress/move-in-list', () => ({
  moveInList: listWrites.moveInList,
}))
vi.mock('@user/repositories/user-list', () => ({
  userListRepository: { advanceFromProgress: listWrites.advanceFromProgress },
}))

const { importLocalService } = await import('@user/services/import-local')

const NOW = new Date('2024-06-01T12:00:00.000Z').getTime()

const episode = (extra: Record<string, unknown> = {}) => ({
  animeId: 1,
  episodeNumber: 3,
  seconds: 120,
  duration: 1400 as number | undefined,
  updatedAt: new Date(NOW - 60_000),
  ...extra,
})
const manga = (extra: Record<string, unknown> = {}) => ({
  mangaId: 13,
  source: 'mangadex' as string | undefined,
  chapterId: '1234' as string | undefined,
  chapterNumber: 12.5 as number | null,
  page: 3,
  pageCount: 20 as number | undefined,
  updatedAt: new Date(NOW - 60_000),
  ...extra,
})

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  repo.findEpisodes.mockResolvedValue([{ id: 31, animeId: 1, number: 3 }])
  repo.findMangaIds.mockResolvedValue([13])
  repo.upsertEpisodes.mockImplementation(async (_u, rows) => rows.length)
  repo.upsertManga.mockImplementation(async (_u, rows) => rows.length)
})

describe('importLocalService.importLocal', () => {
  it('resolves episode ids and keeps the original updatedAt', async () => {
    const result = await importLocalService.importLocal('u1', {
      episodes: [episode()],
      manga: [],
    })

    expect(result).toEqual({ episodes: 1, manga: 0 })
    expect(repo.upsertEpisodes).toHaveBeenCalledWith('u1', [
      {
        animeId: 1,
        episodeId: 31,
        episodeNumber: 3,
        progressSeconds: 120,
        durationSeconds: 1400,
        completed: false,
        updatedAt: new Date(NOW - 60_000),
      },
    ])
  })

  it('marks an episode watched past the completion threshold', async () => {
    await importLocalService.importLocal('u1', {
      episodes: [episode({ seconds: 1300 })],
      manga: [],
    })
    expect(repo.upsertEpisodes.mock.calls[0][1][0].completed).toBe(true)
  })

  it('keeps only the newest entry per episode and per manga', async () => {
    await importLocalService.importLocal('u1', {
      episodes: [
        episode({ seconds: 10, updatedAt: new Date(NOW - 5000) }),
        episode({ seconds: 99, updatedAt: new Date(NOW - 1000) }),
        episode({ seconds: 50, updatedAt: new Date(NOW - 9000) }),
      ],
      manga: [
        manga({ page: 1, updatedAt: new Date(NOW - 9000) }),
        manga({ page: 7, updatedAt: new Date(NOW - 1000) }),
      ],
    })
    const [, episodeRows] = repo.upsertEpisodes.mock.calls[0]
    const [, mangaRows] = repo.upsertManga.mock.calls[0]
    expect(episodeRows).toHaveLength(1)
    expect(episodeRows[0].progressSeconds).toBe(99)
    expect(mangaRows).toHaveLength(1)
    expect(mangaRows[0].page).toBe(7)
  })

  it('clamps a future updatedAt to now so it cannot beat later progress', async () => {
    await importLocalService.importLocal('u1', {
      episodes: [episode({ updatedAt: new Date(NOW + 86_400_000) })],
      manga: [manga({ updatedAt: new Date(NOW + 86_400_000) })],
    })
    expect(repo.upsertEpisodes.mock.calls[0][1][0].updatedAt).toEqual(
      new Date(NOW)
    )
    expect(repo.upsertManga.mock.calls[0][1][0].updatedAt).toEqual(
      new Date(NOW)
    )
  })

  it('skips episodes and manga the catalog does not know', async () => {
    repo.findEpisodes.mockResolvedValue([])
    repo.findMangaIds.mockResolvedValue([])
    const result = await importLocalService.importLocal('u1', {
      episodes: [episode()],
      manga: [manga()],
    })
    expect(result).toEqual({ episodes: 0, manga: 0 })
    expect(repo.upsertEpisodes).not.toHaveBeenCalled()
    expect(repo.upsertManga).not.toHaveBeenCalled()
  })

  it('skips manga entries without a source or chapter, and defaults pageCount', async () => {
    repo.findMangaIds.mockResolvedValue([13, 14, 15])
    await importLocalService.importLocal('u1', {
      episodes: [],
      manga: [
        manga({ mangaId: 13, source: undefined }),
        manga({ mangaId: 14, chapterId: undefined }),
        manga({ mangaId: 15, pageCount: undefined, page: 0 }),
      ],
    })
    const [, rows] = repo.upsertManga.mock.calls[0]
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ mangaId: 15, pageCount: 0 })
  })

  it('never touches the list', async () => {
    await importLocalService.importLocal('u1', {
      episodes: [episode({ seconds: 1400 })],
      manga: [manga()],
    })
    expect(listWrites.moveInList).not.toHaveBeenCalled()
    expect(listWrites.advanceFromProgress).not.toHaveBeenCalled()
  })

  it('does no work for an empty body', async () => {
    const result = await importLocalService.importLocal('u1', {
      episodes: [],
      manga: [],
    })
    expect(result).toEqual({ episodes: 0, manga: 0 })
    expect(repo.findEpisodes).not.toHaveBeenCalled()
    expect(repo.findMangaIds).not.toHaveBeenCalled()
  })
})
