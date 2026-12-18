/**
 * Route tests for `GET /api/user/me`.
 *
 * @module pages/api/user/__tests__/me-route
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
  isEmailEnabled.mockReturnValue(false)
})

describe('GET /api/user/me', () => {
  it('returns data: null with 200 and private, no-store for anonymous callers', async () => {
    const res = await call(GET, { locals: { user: null } })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(body).toEqual({ data: null, status: 200, meta: {} })
    expect(getLook).not.toHaveBeenCalled()
  })

  it('returns user, appearance, and canVerifyEmail=true when unverified and email enabled', async () => {
    getLook.mockResolvedValue({
      themeCss: ':root { --accent: #fff; }',
      themeMode: 'light',
      avatar: '/media/avatars/u1.webp',
    })
    isEmailEnabled.mockReturnValue(true)

    const res = await call(GET, {
      locals: {
        user: {
          id: 'u1',
          name: 'Sebas',
          email: 'sebas@example.com',
          image: 'https://fallback.example/a.png',
          emailVerified: false,
        },
      },
    })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(getLook).toHaveBeenCalledWith('u1')
    expect(body).toEqual({
      data: {
        user: {
          id: 'u1',
          name: 'Sebas',
          email: 'sebas@example.com',
          avatar: '/media/avatars/u1.webp',
          canVerifyEmail: true,
          isAnonymous: false,
        },
        appearance: {
          themeCss: ':root { --accent: #fff; }',
          themeMode: 'light',
        },
      },
      status: 200,
      meta: {},
    })
  })

  it('falls back to user.image, default dark themeMode, and canVerifyEmail=false when verified', async () => {
    getLook.mockResolvedValue({ themeCss: '' })
    isEmailEnabled.mockReturnValue(true)

    const res = await call(GET, {
      locals: {
        user: {
          id: 'u2',
          name: 'Ada',
          email: 'ada@example.com',
          image: 'https://fallback.example/ada.png',
          emailVerified: true,
        },
      },
    })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(body.data).toEqual({
      user: {
        id: 'u2',
        name: 'Ada',
        email: 'ada@example.com',
        avatar: 'https://fallback.example/ada.png',
        canVerifyEmail: false,
        isAnonymous: false,
      },
      appearance: {
        themeCss: '',
        themeMode: 'dark',
      },
    })
  })

  it('returns avatar: null and canVerifyEmail=false when email is disabled', async () => {
    getLook.mockResolvedValue({ themeCss: '' })
    isEmailEnabled.mockReturnValue(false)

    const res = await call(GET, {
      locals: {
        user: {
          id: 'u3',
          name: 'Guest',
          email: 'guest@example.com',
          image: null,
          emailVerified: false,
        },
      },
    })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data.user.avatar).toBeNull()
    expect(body.data.user.canVerifyEmail).toBe(false)
  })

  it('carries the account settings, so cached pages can take them', async () => {
    const account = { userId: 'u1', hasLook: true, settings: null }
    getLook.mockResolvedValue({ themeCss: '', account })

    const res = await call(GET, {
      locals: {
        user: { id: 'u1', name: 'S', email: 's@example.com', image: null },
      },
    })
    const body = await res.json()

    expect(body.data.account).toEqual(account)
  })
})
