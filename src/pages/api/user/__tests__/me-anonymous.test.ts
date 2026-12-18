/**
 * `GET /api/user/me` for anonymous sessions and the `isAnonymous` flag.
 *
 * @module pages/api/user/__tests__/me-anonymous
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUserRouteCaller } from './route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { getLook, isEmailEnabled } = vi.hoisted(() => ({
  getLook: vi.fn(),
  isEmailEnabled: vi.fn(),
}))
vi.mock('@user/services/user-appearance', () => ({
  userAppearanceService: { getLook },
}))
vi.mock('@lib/email', () => ({ isEmailEnabled }))

const { GET } = await import('../me')
const call = createUserRouteCaller('/api/user/me')

beforeEach(() => {
  vi.clearAllMocks()
  getLook.mockResolvedValue({ themeCss: '', themeMode: undefined })
  isEmailEnabled.mockReturnValue(true)
})

describe('GET /api/user/me isAnonymous', () => {
  it('reports isAnonymous=false for an account', async () => {
    const res = await call(GET, {
      locals: {
        user: { id: 'u1', name: 'N', email: 'e@x.io', emailVerified: true },
      },
    })
    const body = await res.json()
    expect(body.data.user.isAnonymous).toBe(false)
  })

  it('reports isAnonymous=true and skips the appearance lookup for a visitor', async () => {
    const res = await call(GET, {
      locals: {
        user: {
          id: 'a1',
          name: 'Anonymous',
          email: 'temp@anonymous.invalid',
          emailVerified: false,
          isAnonymous: true,
        },
      },
    })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(getLook).not.toHaveBeenCalled()
    expect(body.data.user).toEqual({
      id: 'a1',
      name: 'Anonymous',
      email: 'temp@anonymous.invalid',
      avatar: null,
      canVerifyEmail: false,
      isAnonymous: true,
    })
    expect(body.data.appearance).toEqual({ themeCss: '', themeMode: 'dark' })
    expect(body.data.account).toBeNull()
  })
})
