/**
 * Route tests for `/api/user/[userId]` (GET + PATCH).
 *
 * @module pages/api/user/__tests__/user-route
 * @remarks
 * Drives the real validation + error-handling wrappers with a mocked service and the real response
 * schema. Covers the anonymous GET, the authenticated PATCH, and the cross-user forbidden branch.
 * Follows the repo TDD/unit-test layout.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { userProfileFixture } from '@user/__tests__/fixtures/user-profile-response-fixtures'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { getUserProfile, updateUserProfile, requireAuthSession } = vi.hoisted(
  () => ({
    getUserProfile: vi.fn(),
    updateUserProfile: vi.fn(),
    requireAuthSession: vi.fn(),
  })
)
vi.mock('@user/services/user', () => ({
  userService: { getUserProfile, updateUserProfile },
}))
vi.mock('@auth/utils', () => ({ requireAuthSession }))

const { GET, PATCH } = await import('../[userId]')

type RouteFn = (ctx: unknown) => Promise<Response>

beforeEach(() => {
  vi.clearAllMocks()
})

describe('GET /api/user/[userId]', () => {
  it('returns a profile for an anonymous caller', async () => {
    getUserProfile.mockResolvedValue(userProfileFixture)

    const res = await (GET as RouteFn)({
      request: new Request('http://localhost:4321/api/user/bob'),
      params: { userId: 'bob' },
      locals: {},
    })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual(userProfileFixture)
    expect(getUserProfile).toHaveBeenCalledWith({
      userId: 'anonymous',
      targetId: 'bob',
    })
    expect(res.headers.get('Cache-Control') ?? '').not.toContain('no-store')
  })

  it('answers the public view (no last name, birthday or gender) as is', async () => {
    const publicView = {
      id: 'bob',
      avatar: '/media/avatars/bob.webp',
      banner: null,
      name: 'Bob',
    }
    getUserProfile.mockResolvedValue(publicView)

    const res = await (GET as RouteFn)({
      request: new Request('http://localhost:4321/api/user/bob'),
      params: { userId: 'bob' },
      locals: {},
    })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual(publicView)
  })

  it('marks the owner view private and uncacheable', async () => {
    getUserProfile.mockResolvedValue(userProfileFixture)

    const res = await (GET as RouteFn)({
      request: new Request('http://localhost:4321/api/user/bob'),
      params: { userId: 'bob' },
      locals: { user: { id: 'bob' } },
    })

    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
  })

  it("does not mark another user's public view as no-store", async () => {
    getUserProfile.mockResolvedValue(userProfileFixture)

    const res = await (GET as RouteFn)({
      request: new Request('http://localhost:4321/api/user/bob'),
      params: { userId: 'bob' },
      locals: { user: { id: 'alice' } },
    })

    expect(res.headers.get('Cache-Control')).not.toBe('private, no-store')
  })
})

describe('PATCH /api/user/[userId]', () => {
  const patch = (userId: string, locals: Record<string, unknown>) =>
    (PATCH as RouteFn)({
      request: new Request(`http://localhost:4321/api/user/${userId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'New' }),
      }),
      params: { userId },
      locals,
    })

  it('updates the profile for the owner', async () => {
    requireAuthSession.mockReturnValue('bob')
    updateUserProfile.mockResolvedValue({ ...userProfileFixture, name: 'New' })

    const res = await patch('bob', { user: { id: 'bob' } })

    expect(res.status).toBe(200)
    expect(updateUserProfile).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'bob', targetId: 'bob' })
    )
  })

  it('returns 403 when editing another user', async () => {
    requireAuthSession.mockReturnValue('bob')

    const res = await patch('alice', { user: { id: 'bob' } })

    const body = await res.json()
    expect(res.status).toBe(403)
    expect(JSON.stringify(body)).not.toContain('sessionId')
    expect(updateUserProfile).not.toHaveBeenCalled()
  })
})
