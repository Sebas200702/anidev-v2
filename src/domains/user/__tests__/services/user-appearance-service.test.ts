import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  getProfile: vi.fn(),
  css: vi.fn(),
  warn: vi.fn(),
}))
vi.mock('@lib/cache', () => ({
  withCache: async ({ getCache, setCache, compute }: never) => {
    const hit = await (getCache as () => Promise<unknown>)()
    if (hit) return hit
    const value = await (compute as () => Promise<unknown>)()
    await (setCache as (k: unknown, v: unknown) => Promise<void>)(
      undefined,
      value
    )
    return value
  },
}))
vi.mock('@user/cache', () => ({
  userAppearanceCache: {
    key: (id: string) => `k:${id}`,
    get: mocks.get,
    set: mocks.set,
  },
}))
vi.mock('@user/repositories/user', () => ({
  userRepository: { getUserProfileById: mocks.getProfile },
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: mocks.warn } }))
vi.mock('@utils/theme', () => ({ buildAppearanceCss: mocks.css }))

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
    expect(mocks.set).toHaveBeenCalledWith('u1', {
      appearance,
      avatar: 'a.png',
      settings: { x: 1 },
    })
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
