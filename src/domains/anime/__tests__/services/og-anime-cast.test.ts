import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    SENTRY_DSN: undefined,
    APP_BASE_URL: 'http://localhost',
  },
}))
const mocks = vi.hoisted(() => ({
  characters: vi.fn(),
  staff: vi.fn(),
  characterIds: vi.fn(),
  staffIds: vi.fn(),
}))
vi.mock('@anime/cache/anime-character', () => ({
  animeCharacterCache: { get: mocks.characters },
}))
vi.mock('@anime/cache/anime-staff', () => ({
  animeStaffCache: { get: mocks.staff },
}))
vi.mock('@anime/repositories/og-anime-cast', () => ({
  ogAnimeCastRepository: {
    getCharacterIds: mocks.characterIds,
    getStaffIds: mocks.staffIds,
  },
}))

const { ogAnimeCastService } = await import('@anime/services/og-anime-cast')

beforeEach(() => {
  vi.clearAllMocks()
  mocks.characters.mockResolvedValue(null)
  mocks.staff.mockResolvedValue(null)
})

describe('ogAnimeCastService', () => {
  it('caps the page cache at the avatars drawn', async () => {
    mocks.characters.mockResolvedValue(
      Array.from({ length: 40 }, (_, i) => ({ imageUrl: `/media/c/${i}` }))
    )
    const urls = await ogAnimeCastService.getCharacterAvatars(1, 6)
    expect(urls).toHaveLength(6)
    expect(mocks.characterIds).not.toHaveBeenCalled()
  })

  it('limits the narrow query to the avatars drawn on a miss', async () => {
    mocks.characterIds.mockResolvedValue([1, 2, 3])
    const urls = await ogAnimeCastService.getCharacterAvatars(1, 6)
    expect(mocks.characterIds).toHaveBeenCalledWith(1, 6)
    expect(urls).toEqual([
      expect.stringContaining('/character/1/'),
      expect.stringContaining('/character/2/'),
      expect.stringContaining('/character/3/'),
    ])
  })

  it('serves staff from the cache or one limited query', async () => {
    mocks.staff.mockResolvedValue([{ person: { imageUrl: '/media/s/1' } }])
    expect(await ogAnimeCastService.getStaffAvatars(1, 6)).toEqual([
      '/media/s/1',
    ])
    mocks.staff.mockResolvedValue(null)
    mocks.staffIds.mockResolvedValue([7])
    const urls = await ogAnimeCastService.getStaffAvatars(1, 6)
    expect(mocks.staffIds).toHaveBeenCalledWith(1, 6)
    expect(urls[0]).toContain('/staff/7/')
  })
})
