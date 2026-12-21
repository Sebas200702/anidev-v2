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
  cacheGet: vi.fn(),
  characterIds: vi.fn(),
  staffIds: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: mocks.cacheGet,
  cacheSet: vi.fn(),
  cacheDel: vi.fn(),
}))
vi.mock('@manga/repositories/og-manga-cast', () => ({
  ogMangaCastRepository: {
    getCharacterIds: mocks.characterIds,
    getStaffIds: mocks.staffIds,
  },
}))

const { ogMangaCastService } = await import('@manga/services/og-manga-cast')

beforeEach(() => {
  vi.clearAllMocks()
  mocks.cacheGet.mockResolvedValue(null)
})

describe('ogMangaCastService', () => {
  it('limits the narrow queries to the avatars drawn', async () => {
    mocks.characterIds.mockResolvedValue([5, 6])
    mocks.staffIds.mockResolvedValue([8])
    const characters = await ogMangaCastService.getCharacterAvatars(2, 6)
    const staff = await ogMangaCastService.getStaffAvatars(2, 6)
    expect(mocks.characterIds).toHaveBeenCalledWith(2, 6)
    expect(mocks.staffIds).toHaveBeenCalledWith(2, 6)
    expect(characters[0]).toContain('/character/5/')
    expect(staff[0]).toContain('/staff/8/')
  })

  it('reuses the cached page payload, capped, in page order', async () => {
    mocks.cacheGet.mockResolvedValue({
      characters: Array.from({ length: 10 }, (_, i) => ({
        characterId: i,
        name: 'n',
        role: 'Main',
        imageUrl: `/media/c/${i}`,
        voiceActors: [],
      })),
      staff: [],
    })
    const urls = await ogMangaCastService.getCharacterAvatars(2, 6)
    expect(urls).toEqual([0, 1, 2, 3, 4, 5].map((i) => `/media/c/${i}`))
    expect(mocks.characterIds).not.toHaveBeenCalled()
  })
})
