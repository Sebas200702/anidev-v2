/**
 * `GET /api/user/me` for anonymous sessions and the `isAnonymous` flag.
 *
 * @module pages/api/user/__tests__/me-anonymous
 */
import { describe, expect, it, vi } from 'vitest'
import { m } from './me-route-env'
import { resetMeMocksEachTest } from './me-route-mocks'
import { createUserRouteCaller } from './route-caller'

await vi.hoisted(() => import('./me-route-env'))
const { getLook } = m

const { GET } = await import('@/pages/api/user/me')
const call = createUserRouteCaller('/api/user/me')

resetMeMocksEachTest(m, true)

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
