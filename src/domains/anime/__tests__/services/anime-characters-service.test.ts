/**
 * Tests for {@link animeCharacterService}.
 *
 * @module domains/anime/__tests__/services/anime-characters-service
 * @remarks
 * Exercises the compute pipeline in isolation ({@link withStaleCache} mocked to run `compute`).
 * Covers the ref → character/voice → staff fan-out and de-duplication of staff ids before the
 * mapper call. Follows the repo TDD/unit-test layout.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache', () =>
  import('@shared/__tests__/helpers/cache-mock').then((m) =>
    m.staleCacheModule()
  )
)
vi.mock('@lib/cache/config', () => ({ CacheTtl: { Stale: 1, Long: 3 } }))
vi.mock('@anime/cache/anime-character', () => ({
  animeCharacterCache: { key: () => 'k', get: vi.fn(), set: vi.fn() },
}))

const { getCharacterRefs, getCharacters, getVoices, getStaff, mapCharacters } =
  vi.hoisted(() => ({
    getCharacterRefs: vi.fn(),
    getCharacters: vi.fn(),
    getVoices: vi.fn(),
    getStaff: vi.fn(),
    mapCharacters: vi.fn(),
  }))

vi.mock('@anime/repositories/anime-characters', () => ({
  animeCharacterRepository: { getCharacterRefsByAnimeId: getCharacterRefs },
}))
vi.mock('@anime/repositories/character', () => ({
  characterRepository: { getManyByMalIds: getCharacters },
}))
vi.mock('@anime/repositories/character-staff', () => ({
  characterStaffRepository: { getVoicesByCharacterIds: getVoices },
}))
vi.mock('@anime/repositories/staff', () => ({
  staffRepository: { getManyByMalIds: getStaff },
}))
vi.mock('@anime/mappers/anime-character', () => ({
  mapAnimeCharacters: mapCharacters,
}))

const { assertExists } = vi.hoisted(() => ({ assertExists: vi.fn() }))
vi.mock('../../services/anime-episodes/helpers', () => ({
  assertAnimeExists: assertExists,
}))

import { animeCharacterService } from '@anime/services/anime-characters'

describe('animeCharacterService.getAnimeCharacters', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fans out by ids and dedupes staff before mapping', async () => {
    getCharacterRefs.mockResolvedValue([
      { characterId: 100 },
      { characterId: 200 },
    ])
    getCharacters.mockResolvedValue([{ malId: 100, name: 'Spike' }])
    getVoices.mockResolvedValue([
      { characterId: 100, staffId: 500 },
      { characterId: 200, staffId: 500 },
    ])
    getStaff.mockResolvedValue([{ malId: 500 }])
    mapCharacters.mockReturnValue(['character'])

    const { value } = await animeCharacterService.getAnimeCharacters(5114)

    expect(getCharacters).toHaveBeenCalledWith([100, 200])
    expect(getVoices).toHaveBeenCalledWith([100, 200])
    expect(getStaff).toHaveBeenCalledWith([500])
    expect(value).toEqual(['character'])
  })

  it('drops characters with a provisional name and their refs', async () => {
    getCharacterRefs.mockResolvedValue([
      { characterId: 100 },
      { characterId: 300 },
    ])
    getCharacters.mockResolvedValue([
      { malId: 100, name: 'Spike' },
      { malId: 300, name: 'Personaje 300' },
    ])
    getVoices.mockResolvedValue([])
    getStaff.mockResolvedValue([])
    mapCharacters.mockReturnValue([])

    await animeCharacterService.getAnimeCharacters(5114)

    expect(mapCharacters).toHaveBeenCalledWith(
      expect.objectContaining({
        refs: [{ characterId: 100 }],
        characters: [{ malId: 100, name: 'Spike' }],
      })
    )
  })
})

describe('animeCharacterService — missing or adult anime', () => {
  beforeEach(() => vi.clearAllMocks())

  it('rejects before reading any repository, so [] is never cached', async () => {
    assertExists.mockRejectedValue(new Error('ANIME_NOT_FOUND'))

    await expect(animeCharacterService.getAnimeCharacters(9)).rejects.toThrow(
      'ANIME_NOT_FOUND'
    )

    expect(assertExists).toHaveBeenCalledWith(9)
    expect(getCharacterRefs).not.toHaveBeenCalled()
  })

  it('skips the existence check when the caller already resolved the anime', async () => {
    getCharacterRefs.mockResolvedValue([])
    getCharacters.mockResolvedValue([])
    getVoices.mockResolvedValue([])
    getStaff.mockResolvedValue([])
    mapCharacters.mockReturnValue([])

    await animeCharacterService.getAnimeCharacters(9, { animeKnown: true })

    expect(assertExists).not.toHaveBeenCalled()
    expect(getCharacterRefs).toHaveBeenCalledWith(9)
  })
})
