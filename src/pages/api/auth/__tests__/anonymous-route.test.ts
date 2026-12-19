/**
 * Route tests for `POST /api/auth/anonymous`.
 *
 * @module pages/api/auth/__tests__/anonymous-route
 * @remarks Real bot guard, error handling and envelope; Better Auth is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { signInAnonymous } = vi.hoisted(() => ({ signInAnonymous: vi.fn() }))
vi.mock('@lib/auth/server', () => ({
  auth: { api: { signInAnonymous } },
}))

const { POST } = await import('@/pages/api/auth/anonymous')

type RouteFn = (ctx: unknown) => Promise<Response>

const BROWSER_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36'

const call = (
  headers: Record<string, string> = {},
  locals: Record<string, unknown> = { user: null }
) =>
  (POST as unknown as RouteFn)({
    request: new Request('http://localhost:4321/api/auth/anonymous', {
      method: 'POST',
      headers: {
        'user-agent': BROWSER_UA,
        'sec-fetch-site': 'same-origin',
        ...headers,
      },
    }),
    params: {},
    locals,
  })

beforeEach(() => {
  vi.clearAllMocks()
  signInAnonymous.mockResolvedValue({
    headers: new Headers({ 'set-cookie': 'better-auth.session_token=abc' }),
    response: {
      token: 'secret-token',
      user: { id: 'anon-1', isAnonymous: true, name: 'Anonymous' },
    },
  })
})

describe('POST /api/auth/anonymous', () => {
  it('creates an anonymous session and forwards the cookie', async () => {
    const res = await call()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(res.headers.get('set-cookie')).toContain('session_token=abc')
    expect(body.data).toEqual({ user: { id: 'anon-1', isAnonymous: true } })
    expect(JSON.stringify(body)).not.toContain('secret-token')
    expect(signInAnonymous).toHaveBeenCalledTimes(1)
  })

  it('accepts a same-origin Origin header when Sec-Fetch-Site is absent', async () => {
    const res = await call({
      'sec-fetch-site': '',
      origin: 'http://localhost:4321',
    })
    expect(res.status).toBe(200)
  })

  it.each([
    'Googlebot/2.1 (+http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; bingbot/2.0)',
    'Mozilla/5.0 (compatible; AhrefsBot/7.0)',
    'curl/8.4.0',
    'python-requests/2.31',
    '',
  ])('rejects the non-browser user agent %j with 403', async (ua) => {
    const res = await call({ 'user-agent': ua })
    expect(res.status).toBe(403)
    expect(signInAnonymous).not.toHaveBeenCalled()
  })

  it('rejects a cross-site request with 403', async () => {
    const res = await call({ 'sec-fetch-site': 'cross-site' })
    expect(res.status).toBe(403)
    expect(signInAnonymous).not.toHaveBeenCalled()
  })

  it('rejects a request with neither Sec-Fetch-Site nor a matching Origin', async () => {
    expect((await call({ 'sec-fetch-site': '' })).status).toBe(403)
    expect(
      (await call({ 'sec-fetch-site': '', origin: 'https://evil.example' }))
        .status
    ).toBe(403)
    expect(signInAnonymous).not.toHaveBeenCalled()
  })

  it('returns the current user without creating another when signed in', async () => {
    const res = await call(
      {},
      { user: { id: 'u1', isAnonymous: false, email: 'a@b.c' } }
    )
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual({ user: { id: 'u1', isAnonymous: false } })
    expect(res.headers.get('set-cookie')).toBeNull()
    expect(signInAnonymous).not.toHaveBeenCalled()
  })

  it('is idempotent for an existing anonymous session', async () => {
    const res = await call({}, { user: { id: 'anon-1', isAnonymous: true } })
    const body = await res.json()

    expect(body.data).toEqual({ user: { id: 'anon-1', isAnonymous: true } })
    expect(signInAnonymous).not.toHaveBeenCalled()
  })

  it('still guards bots when a session exists', async () => {
    const res = await call(
      { 'user-agent': 'Googlebot/2.1' },
      { user: { id: 'u1' } }
    )
    expect(res.status).toBe(403)
  })
})
