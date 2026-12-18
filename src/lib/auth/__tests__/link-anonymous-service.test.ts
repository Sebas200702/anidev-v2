/**
 * Unit tests for the link service called from Better Auth's `onLinkAccount`.
 *
 * @module lib/auth/__tests__/link-anonymous-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { moveAllUserData, warn } = vi.hoisted(() => ({
  moveAllUserData: vi.fn(),
  warn: vi.fn(),
}))
vi.mock('@lib/auth/link-anonymous/repository', () => ({ moveAllUserData }))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn, error: vi.fn() },
}))

const { linkAnonymousAccount } = await import('@lib/auth/link-anonymous')

beforeEach(() => {
  vi.resetAllMocks()
  moveAllUserData.mockResolvedValue(true)
})

describe('linkAnonymousAccount', () => {
  it('moves the data of the anonymous user to the new one', async () => {
    await linkAnonymousAccount({
      anonymousUser: { user: { id: 'anon-1', isAnonymous: true } },
      newUser: { user: { id: 'new-1' } },
    } as never)

    expect(moveAllUserData).toHaveBeenCalledWith('anon-1', 'new-1')
  })

  it('logs and moves nothing when the source user is not anonymous', async () => {
    moveAllUserData.mockResolvedValue(false)

    await expect(
      linkAnonymousAccount({
        anonymousUser: { user: { id: 'real-1' } },
        newUser: { user: { id: 'new-1' } },
      } as never)
    ).resolves.toBeUndefined()

    expect(warn).toHaveBeenCalledWith(
      { anonymousId: 'real-1', newId: 'new-1' },
      expect.stringContaining('not anonymous')
    )
  })

  it('does nothing when both ids are the same user', async () => {
    await linkAnonymousAccount({
      anonymousUser: { user: { id: 'u1', isAnonymous: true } },
      newUser: { user: { id: 'u1' } },
    } as never)
    expect(moveAllUserData).not.toHaveBeenCalled()
  })

  it('does nothing when the new user is itself anonymous', async () => {
    await linkAnonymousAccount({
      anonymousUser: { user: { id: 'a', isAnonymous: true } },
      newUser: { user: { id: 'b', isAnonymous: true } },
    } as never)
    expect(moveAllUserData).not.toHaveBeenCalled()
  })

  it('lets a failed move fail the link so the anonymous data is kept', async () => {
    moveAllUserData.mockRejectedValue(new Error('boom'))
    await expect(
      linkAnonymousAccount({
        anonymousUser: { user: { id: 'a', isAnonymous: true } },
        newUser: { user: { id: 'b' } },
      } as never)
    ).rejects.toThrow('boom')
  })
})
