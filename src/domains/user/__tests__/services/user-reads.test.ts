/**
 * Tests for the read path of {@link userService.getUserProfile}.
 *
 * @module domains/user/__tests__/services/user-reads
 * @remarks
 * `withCache` is mocked to run `getCache` then `compute` then `setCache`. Covers the public-view
 * happy path, the not-found error, and the mapping call. Follows the repo TDD/unit-test layout.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UserNotFoundError } from '@user/errors'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
vi.mock('@lib/cache', () =>
  import('@shared/__tests__/helpers/cache-mock').then((m) => m.cacheModule())
)
vi.mock('@user/cache', () => ({
  userProfileCache: { key: () => 'k', get: vi.fn(), set: vi.fn() },
}))

const { getUserProfileById, mapUserProfile } = vi.hoisted(() => ({
  getUserProfileById: vi.fn(),
  mapUserProfile: vi.fn(),
}))
vi.mock('@user/repositories/user', () => ({
  userRepository: { getUserProfileById },
}))
vi.mock('@user/mappers/user', () => ({ mapUserProfile }))

import { userService } from '@user/services/user'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('userService.getUserProfile', () => {
  it('loads, maps, and returns a public profile', async () => {
    getUserProfileById.mockResolvedValue({ id: 'bob' })
    mapUserProfile.mockReturnValue({ id: 'bob', name: 'Bob' })

    const result = await userService.getUserProfile({
      userId: 'alice',
      targetId: 'bob',
    })

    expect(getUserProfileById).toHaveBeenCalledWith('bob')
    expect(mapUserProfile).toHaveBeenCalledWith({ userProfile: { id: 'bob' } })
    expect(result).toEqual({ id: 'bob', name: 'Bob' })
  })

  describe('identity privacy', () => {
    const full = {
      id: 'bob',
      name: 'Bob',
      lastName: 'Builder',
      birthday: '1990-01-01',
      gender: 'male',
      avatar: '/a.webp',
      banner: null,
      preferences: { favoriteAnimes: [1] },
      history: { watchedAnimes: [2] },
    }

    beforeEach(() => {
      getUserProfileById.mockResolvedValue({ id: 'bob' })
      mapUserProfile.mockImplementation(() => structuredClone(full))
    })

    it('gives the owner the full payload', async () => {
      expect(
        await userService.getUserProfile({ userId: 'bob', targetId: 'bob' })
      ).toEqual(full)
    })

    it.each(['anonymous', 'alice'])(
      'shows %s only the public profile fields',
      async (userId) => {
        expect(
          await userService.getUserProfile({ userId, targetId: 'bob' })
        ).toEqual({ id: 'bob', name: 'Bob', avatar: '/a.webp', banner: null })
      }
    )
  })

  it('throws UserNotFoundError when the profile is missing', async () => {
    getUserProfileById.mockResolvedValue(undefined)

    await expect(
      userService.getUserProfile({ userId: 'alice', targetId: 'bob' })
    ).rejects.toBeInstanceOf(UserNotFoundError)
  })
})
