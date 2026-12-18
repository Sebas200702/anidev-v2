/**
 * Unit tests for the link service called from Better Auth's `onLinkAccount`.
 *
 * @module lib/auth/__tests__/link-anonymous-service
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { moveAllUserData } = vi.hoisted(() => ({ moveAllUserData: vi.fn() }))
vi.mock('@lib/auth/link-anonymous/repository', () => ({ moveAllUserData }))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const { linkAnonymousAccount } = await import('@lib/auth/link-anonymous')

beforeEach(() => {
  vi.resetAllMocks()
  moveAllUserData.mockResolvedValue(undefined)
})

describe('linkAnonymousAccount', () => {
  it('moves the data of the anonymous user to the new one', async () => {
    await linkAnonymousAccount({
      anonymousUser: { user: { id: 'anon-1', isAnonymous: true } },
      newUser: { user: { id: 'new-1' } },
    } as never)

    expect(moveAllUserData).toHaveBeenCalledWith('anon-1', 'new-1')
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
