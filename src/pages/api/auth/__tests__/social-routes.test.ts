/**
 * Route tests for the provider sign-in, callback and link endpoints.
 *
 * @module pages/api/auth/__tests__/social-routes
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_BASE_URL: 'http://localhost:4321',
  },
}))

const m = vi.hoisted(() => ({
  start: vi.fn(),
  callback: vi.fn(),
  link: vi.fn(),
}))
vi.mock('@auth/services/social-sign-in', () => ({ socialSignInService: m }))

const { GET: startRoute } = await import('@/pages/api/auth/sign-in/[provider]')
const { GET: callbackRoute } = await import(
  '@/pages/api/auth/callback/[provider]'
)
const { POST: linkRoute, ...linkModule } = await import(
  '@/pages/api/auth/link/[provider]'
)

const redirect = new Response(null, {
  status: 302,
  headers: { Location: '/x' },
})
const ctx = (user: unknown = null) =>
  ({
    request: new Request('http://localhost/api/auth/x'),
    params: { provider: 'discord' },
    locals: { user, session: null },
  }) as never

beforeEach(() => {
  vi.clearAllMocks()
  m.start.mockResolvedValue(redirect)
  m.callback.mockResolvedValue(redirect)
  m.link.mockResolvedValue(redirect)
})

describe('provider auth routes', () => {
  it('exposes link only as POST (CSRF-protected by checkOrigin)', () => {
    expect('GET' in linkModule).toBe(false)
  })

  it('passes the start and callback redirects through', async () => {
    expect((await startRoute(ctx())).status).toBe(302)
    expect((await callbackRoute(ctx())).status).toBe(302)
  })

  it('requires a session to link', async () => {
    const res = await linkRoute(ctx())
    expect(res.status).toBe(401)
    expect(m.link).not.toHaveBeenCalled()
  })

  it('links for a signed-in user', async () => {
    const res = await linkRoute(ctx({ id: 'u1' }))
    expect(res.status).toBe(302)
    expect(m.link).toHaveBeenCalledWith('discord', expect.any(Request))
  })
})
