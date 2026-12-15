/**
 * Tests for {@link animeStaffService}.
 *
 * @module domains/anime/__tests__/services/anime-staff-service
 * @remarks
 * Exercises the compute pipeline in isolation ({@link withStaleCache} mocked to run `compute`).
 * Covers ref → staff fan-out and the empty-staff result. Follows the repo TDD/unit-test layout.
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
vi.mock('@anime/cache/anime-staff', () => ({
  animeStaffCache: { key: () => 'k', get: vi.fn(), set: vi.fn() },
}))

const { getAnimeStaffRefs, getStaff, mapStaff } = vi.hoisted(() => ({
  getAnimeStaffRefs: vi.fn(),
  getStaff: vi.fn(),
  mapStaff: vi.fn(),
}))

vi.mock('@anime/repositories/anime-staff', () => ({
  animeStaffRepository: { getAnimeStaffByAnimeMalId: getAnimeStaffRefs },
}))
vi.mock('@anime/repositories/staff', () => ({
  staffRepository: { getManyByMalIds: getStaff },
}))
vi.mock('@anime/mappers/anime-staff', () => ({ mapAnimeStaff: mapStaff }))

const { assertExists } = vi.hoisted(() => ({ assertExists: vi.fn() }))
vi.mock('../../services/anime-episodes/helpers', () => ({
  assertAnimeExists: assertExists,
}))

import { animeStaffService } from '@anime/services/anime-staff'

describe('animeStaffService.getAnimeStaff', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('resolves staff by ref ids and maps them', async () => {
    getAnimeStaffRefs.mockResolvedValue([{ staffId: 1 }, { staffId: 2 }])
    getStaff.mockResolvedValue([{ malId: 1 }, { malId: 2 }])
    mapStaff.mockReturnValue(['staff'])

    const { value } = await animeStaffService.getAnimeStaff(20)

    expect(getStaff).toHaveBeenCalledWith([1, 2])
    expect(mapStaff).toHaveBeenCalledWith({
      staff: [{ malId: 1 }, { malId: 2 }],
      animeStaff: [{ staffId: 1 }, { staffId: 2 }],
    })
    expect(value).toEqual(['staff'])
  })

  it('returns whatever the mapper produces for empty refs', async () => {
    getAnimeStaffRefs.mockResolvedValue([])
    getStaff.mockResolvedValue([])
    mapStaff.mockReturnValue([])

    const { value } = await animeStaffService.getAnimeStaff(20)

    expect(getStaff).toHaveBeenCalledWith([])
    expect(value).toEqual([])
  })
})

describe('animeStaffService — missing or adult anime', () => {
  beforeEach(() => vi.clearAllMocks())

  it('rejects before reading any repository, so [] is never cached', async () => {
    assertExists.mockRejectedValue(new Error('ANIME_NOT_FOUND'))

    await expect(animeStaffService.getAnimeStaff(9)).rejects.toThrow(
      'ANIME_NOT_FOUND'
    )

    expect(assertExists).toHaveBeenCalledWith(9)
    expect(getAnimeStaffRefs).not.toHaveBeenCalled()
  })

  it('skips the existence check when the caller already resolved the anime', async () => {
    getAnimeStaffRefs.mockResolvedValue([])
    getStaff.mockResolvedValue([])
    mapStaff.mockReturnValue([])

    await animeStaffService.getAnimeStaff(9, { animeKnown: true })

    expect(assertExists).not.toHaveBeenCalled()
    expect(getAnimeStaffRefs).toHaveBeenCalledWith(9)
  })
})
