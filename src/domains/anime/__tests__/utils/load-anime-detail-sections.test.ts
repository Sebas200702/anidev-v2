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

const { loadAnimeDetailSections } = await import(
  '@anime/utils/load-anime-detail-sections'
)

const full = { malId: 1, title: 'Cowboy Bebop' }
const characters = [{ malId: 1, name: 'Spike Spiegel' }]
const staff = [{ person: { malId: 2, name: 'Shinichirou Watanabe' } }]
const media = [{ id: 1, mediaType: 'trailer', url: '/media/x' }]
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
})

describe('loadAnimeDetailSections', () => {
  it('returns every section when all sources succeed', async () => {
    expect(await loadAnimeDetailSections(1)).toEqual({
      full,
      characters,
      staff,
      media,
    })
    expect(mocks.getMediaPage).toHaveBeenCalledWith({
      malId: 1,
      page: 1,
      limit: 12,
    })
  })

  it('returns null when the full aggregate fails', async () => {
    mocks.getAnimeFullByMalId.mockRejectedValue(infraError())
    expect(await loadAnimeDetailSections(1)).toBeNull()
  })

  it('hides only the secondary sections that fail', async () => {
    mocks.getAnimeCharacters.mockRejectedValue(infraError())
    mocks.getMediaPage.mockRejectedValue(new Error('boom'))

    expect(await loadAnimeDetailSections(1)).toEqual({
      full,
      characters: null,
      staff,
      media: null,
    })
  })
})
