/**
 * Tests for {@link loadAnimeDetailSections}.
 *
 * @module domains/anime/__tests__/utils/load-anime-detail-sections
 * @remarks
 * The full detail aggregate is required (its failure returns `null` so the
 * page degrades to 503); characters, staff and media are secondary sources
 * whose failure only hides their section (`null`).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ANIME_DETAIL_MEDIA_LIMIT } from '@anime/constants'
import { hasLoadFailure } from '@lib/observability/load-failure'
import { runWithRequestTiming } from '@lib/observability/request-timing'
import { InfraError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const mocks = vi.hoisted(() => ({
  getAnimeFullByMalId: vi.fn(),
  getAnimeCharacters: vi.fn(),
  getAnimeStaff: vi.fn(),
  getMediaPage: vi.fn(),
  getEpisodes: vi.fn(),
  getRelatedCardsFor: vi.fn(),
  findSourceManga: vi.fn(),
  getTimeline: vi.fn(),
}))
vi.mock('@anime/services/anime-full', () => ({
  animeFullService: { getAnimeFullByMalId: mocks.getAnimeFullByMalId },
}))
vi.mock('@anime/services/anime-characters', () => ({
  animeCharacterService: { getAnimeCharacters: mocks.getAnimeCharacters },
}))
vi.mock('@anime/services/anime-staff', () => ({
  animeStaffService: { getAnimeStaff: mocks.getAnimeStaff },
}))
vi.mock('@anime/services/anime-media', () => ({
  animeMediaService: { getMediaPage: mocks.getMediaPage },
}))
vi.mock('@anime/services/anime-episodes', () => ({
  animeEpisodesService: { getEpisodes: mocks.getEpisodes },
}))
vi.mock('@anime/services/anime-related', () => ({
  animeRelatedService: { getRelatedCardsFor: mocks.getRelatedCardsFor },
}))
vi.mock('@anime/services/anime-source-manga', () => ({
  animeSourceMangaService: { findSourceManga: mocks.findSourceManga },
}))

vi.mock('@anime/services/anime-timeline', () => ({
  animeTimelineService: { getTimeline: mocks.getTimeline },
}))

const { loadAnimeDetailSections } = await import(
  '@anime/utils/load-anime-detail-sections'
)

const full = {
  malId: 1,
  title: 'Cowboy Bebop',
  relations: [
    {
      relation: 'Side story',
      entry: [
        { relatedId: 5, title: 'Tengoku no Tobira', url: '' },
        { relatedId: 17205, title: 'Ein no Natsuyasumi', url: '' },
      ],
    },
    {
      relation: 'side story',
      entry: [{ relatedId: 5, title: 'Tengoku no Tobira', url: '' }],
    },
    { relation: 'other', entry: [{ relatedId: 404, title: 'Gone', url: '' }] },
  ],
}
const card = (malId: number) => ({ malId, title: `Anime ${malId}` })
const characters = [{ malId: 1, name: 'Spike Spiegel' }]
const staff = [{ person: { malId: 2, name: 'Shinichirou Watanabe' } }]
const episodes = {
  list: [{ id: 46, number: 1, title: 'Asteroid Blues' }],
  total: 26,
}
const media = [{ id: 1, mediaType: 'trailer', url: '/media/x' }]
const watchOrder = [{ position: 1, malId: 1, isCurrent: true }]
const timeline = {
  main: watchOrder,
  branches: [],
  order: { active: 'release' as const, storyAvailable: false },
}
const infraError = () => new InfraError(ErrorCodes.DB_ERROR, 'db down')

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getAnimeFullByMalId.mockResolvedValue({ value: full, isStale: false })
  mocks.getAnimeCharacters.mockResolvedValue({
    value: characters,
    isStale: false,
  })
  mocks.getAnimeStaff.mockResolvedValue({ value: staff, isStale: false })
  mocks.getMediaPage.mockResolvedValue({
    value: { list: media, total: 1 },
    isStale: false,
  })
  mocks.getEpisodes.mockResolvedValue({ value: episodes, isStale: false })
  mocks.getRelatedCardsFor.mockResolvedValue([card(5), card(17205)])
  mocks.getTimeline.mockResolvedValue(timeline)
})

describe('loadAnimeDetailSections', () => {
  it('returns every section when all sources succeed', async () => {
    expect(await loadAnimeDetailSections(1)).toEqual({
      full,
      episodes,
      characters,
      staff,
      media,
      related: [
        { relation: 'Side story', anime: card(5) },
        { relation: 'Side story', anime: card(17205) },
      ],
      sourceManga: null,
      timeline,
    })
    expect(mocks.getTimeline).toHaveBeenCalledTimes(1)
    // Duplicate relation groups collapse to one id each.
    expect(mocks.getRelatedCardsFor).toHaveBeenCalledWith(1, [5, 17205, 404])
    expect(mocks.getMediaPage).toHaveBeenCalledWith({
      malId: 1,
      page: 1,
      limit: ANIME_DETAIL_MEDIA_LIMIT,
      animeKnown: true,
    })
  })

  it('tells the services the anime is already resolved', async () => {
    await loadAnimeDetailSections(1)

    const known = { animeKnown: true }
    expect(mocks.getAnimeCharacters).toHaveBeenCalledWith(1, known)
    expect(mocks.getAnimeStaff).toHaveBeenCalledWith(1, known)
    expect(mocks.getMediaPage).toHaveBeenCalledWith(
      expect.objectContaining(known)
    )
    expect(mocks.getEpisodes).toHaveBeenCalledWith(
      expect.objectContaining(known)
    )
  })

  it('forwards the timeline order and defaults to release', async () => {
    await loadAnimeDetailSections(1)
    expect(mocks.getTimeline).toHaveBeenLastCalledWith(1, 'release')
    await loadAnimeDetailSections(1, 'story')
    expect(mocks.getTimeline).toHaveBeenLastCalledWith(1, 'story')
  })

  it('returns null when the full aggregate fails', async () => {
    mocks.getAnimeFullByMalId.mockRejectedValue(infraError())
    expect(await loadAnimeDetailSections(1)).toBeNull()
  })

  it('hides only the secondary sections that fail', async () => {
    mocks.getAnimeCharacters.mockRejectedValue(infraError())
    mocks.getMediaPage.mockRejectedValue(new Error('boom'))
    mocks.getEpisodes.mockRejectedValue(infraError())
    mocks.getRelatedCardsFor.mockRejectedValue(infraError())
    mocks.getTimeline.mockRejectedValue(infraError())

    expect(await loadAnimeDetailSections(1)).toEqual({
      full,
      episodes: null,
      characters: null,
      staff,
      media: null,
      related: null,
      sourceManga: null,
      timeline: {
        main: [],
        branches: [],
        order: { active: 'release', storyAvailable: false },
      },
    })
  })

  it('starts related cards and the source-manga lookup before the other sections finish', async () => {
    let finishCast: (v: unknown) => void = () => undefined
    mocks.getAnimeCharacters.mockReturnValue(
      new Promise((resolve) => {
        finishCast = resolve
      })
    )
    mocks.getAnimeFullByMalId.mockResolvedValue({
      value: { ...full, source: 'Manga' },
      isStale: false,
    })
    mocks.findSourceManga.mockResolvedValue({ malId: 77, title: 'Berserk' })

    const pending = loadAnimeDetailSections(1)
    await vi.waitFor(() => {
      expect(mocks.getRelatedCardsFor).toHaveBeenCalledTimes(1)
      expect(mocks.findSourceManga).toHaveBeenCalledWith(1)
    })
    finishCast({ value: characters, isStale: false })

    expect((await pending)?.sourceManga).toEqual({
      malId: 77,
      title: 'Berserk',
    })
  })

  it('skips the source-manga lookup for titles not adapted from a manga', async () => {
    await loadAnimeDetailSections(1)
    expect(mocks.findSourceManga).not.toHaveBeenCalled()
  })

  it('hides the source manga when the lookup fails', async () => {
    mocks.getAnimeFullByMalId.mockResolvedValue({
      value: { ...full, source: 'Manga' },
      isStale: false,
    })
    mocks.findSourceManga.mockRejectedValue(infraError())
    expect((await loadAnimeDetailSections(1))?.sourceManga).toBeNull()
  })

  describe('with a tab', () => {
    const calls = () => ({
      characters: mocks.getAnimeCharacters.mock.calls.length,
      staff: mocks.getAnimeStaff.mock.calls.length,
      media: mocks.getMediaPage.mock.calls.length,
      episodes: mocks.getEpisodes.mock.calls.length,
      related: mocks.getRelatedCardsFor.mock.calls.length,
      timeline: mocks.getTimeline.mock.calls.length,
    })

    it('loads only the sections the tab renders', async () => {
      const sections = await loadAnimeDetailSections(1, 'release', 'characters')

      expect(calls()).toEqual({
        characters: 1,
        staff: 0,
        media: 0,
        episodes: 0,
        related: 0,
        timeline: 0,
      })
      expect(sections?.characters).toEqual(characters)
      expect(sections?.staff).toBeNull()
      expect(mocks.findSourceManga).not.toHaveBeenCalled()
    })

    it('loads the timeline alone for the timeline tab', async () => {
      const sections = await loadAnimeDetailSections(1, 'story', 'timeline')

      expect(calls()).toMatchObject({ characters: 0, timeline: 1 })
      expect(mocks.getTimeline).toHaveBeenCalledWith(1, 'story')
      expect(sections?.timeline).toEqual(timeline)
    })

    it('loads what Overview summarizes, without the episodes', async () => {
      await loadAnimeDetailSections(1, 'release', 'overview')

      expect(calls()).toEqual({
        characters: 1,
        staff: 1,
        media: 1,
        episodes: 0,
        related: 1,
        timeline: 1,
      })
    })

    it('loads nothing besides the aggregate for the music tab', async () => {
      const sections = await loadAnimeDetailSections(1, 'release', 'music')

      expect(Object.values(calls()).every((n) => n === 0)).toBe(true)
      expect(sections?.full).toEqual(full)
    })
  })
})

describe('load failure mark', () => {
  const failed = () =>
    runWithRequestTiming(async () => {
      await loadAnimeDetailSections(1)
      return hasLoadFailure()
    })

  it('is not set when every source answers, even with nothing', async () => {
    mocks.getAnimeStaff.mockResolvedValue({ value: [], isStale: false })

    await expect(failed()).resolves.toBe(false)
  })

  it('is set when a secondary source fails', async () => {
    mocks.getAnimeStaff.mockRejectedValue(infraError())

    await expect(failed()).resolves.toBe(true)
  })

  it('is set when the aggregate is served degraded or stale', async () => {
    mocks.getAnimeFullByMalId.mockResolvedValue({ value: full, isStale: true })

    await expect(failed()).resolves.toBe(true)
  })
})
