import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  getProfile: vi.fn(),
  css: vi.fn(),
  warn: vi.fn(),
}))
vi.mock('@lib/cache/cache-primitives', () => ({
  cacheGet: mocks.get,
  cacheSet: mocks.set,
  cacheDel: vi.fn(),
}))
vi.mock('@user/repositories/user', () => ({
  userRepository: { getUserProfileById: mocks.getProfile },
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: mocks.warn } }))
vi.mock('@utils/theme', () => ({ buildAppearanceCss: mocks.css }))

import { CacheTtl } from '@lib/cache/config'
import { userAppearanceService } from '@user/services/user-appearance'

beforeEach(() => {
  vi.clearAllMocks()
  mocks.get.mockResolvedValue(null)
  mocks.css.mockReturnValue('css')
})

describe('userAppearanceService.getLook', () => {
  it('builds the look from the profile and caches it', async () => {
    const appearance = { mode: 'dark' }
    mocks.getProfile.mockResolvedValue({
      appearance,
      avatar: 'a.png',
      settings: { x: 1 },
    })
    const look = await userAppearanceService.getLook('u1')
    expect(look).toEqual({
      themeCss: 'css',
      themeMode: 'dark',
      avatar: 'a.png',
      account: { userId: 'u1', hasLook: true, settings: { x: 1 } },
    })
    expect(mocks.css).toHaveBeenCalledWith(appearance)
    expect(mocks.get).toHaveBeenCalledWith('user:appearance:v3:u1')
    expect(mocks.set).toHaveBeenCalledWith(
      'user:appearance:v3:u1',
      { appearance, avatar: 'a.png', settings: { x: 1 } },
      { ttlSeconds: CacheTtl.Medium }
    )
  })

  it('treats a user who never chose a look as stock', async () => {
    mocks.getProfile.mockResolvedValue(null)
    const look = await userAppearanceService.getLook('u2')
    expect(mocks.css).toHaveBeenCalledWith(undefined)
    expect(look).toMatchObject({
      avatar: undefined,
      themeMode: undefined,
      account: { userId: 'u2', hasLook: false, settings: null },
    })
  })

  it('falls back to the stock look on failure', async () => {
    mocks.getProfile.mockRejectedValue(new Error('db down'))
    expect(await userAppearanceService.getLook('u3')).toEqual({
      themeCss: '',
      account: null,
    })
    expect(mocks.warn).toHaveBeenCalled()
  })
})
