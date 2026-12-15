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
  getRelatedCards: vi.fn(),
  getWatchOrder: vi.fn(),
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
  animeRelatedService: { getRelatedCards: mocks.getRelatedCards },
}))

vi.mock('@anime/services/anime-timeline', () => ({
  animeTimelineService: { getTimeline: mocks.getTimeline },
}))
vi.mock('@anime/services/anime-watch-order', () => ({
  animeWatchOrderService: { getWatchOrder: mocks.getWatchOrder },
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
  mocks.getRelatedCards.mockResolvedValue([card(5), card(17205)])
  mocks.getWatchOrder.mockResolvedValue(watchOrder)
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
      watchOrder,
      timeline,
    })
    expect(mocks.getWatchOrder).toHaveBeenCalledWith(1)
    // Duplicate relation groups collapse to one id each.
    expect(mocks.getRelatedCards).toHaveBeenCalledWith([5, 17205, 404])
    expect(mocks.getMediaPage).toHaveBeenCalledWith({
      malId: 1,
      page: 1,
      limit: ANIME_DETAIL_MEDIA_LIMIT,
    })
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
    mocks.getRelatedCards.mockRejectedValue(infraError())
    mocks.getWatchOrder.mockRejectedValue(infraError())
    mocks.getTimeline.mockRejectedValue(infraError())

    expect(await loadAnimeDetailSections(1)).toEqual({
      full,
      episodes: null,
      characters: null,
      staff,
      media: null,
      related: null,
      watchOrder: [],
      timeline: {
        main: [],
        branches: [],
        order: { active: 'release', storyAvailable: false },
      },
    })
  })
})
