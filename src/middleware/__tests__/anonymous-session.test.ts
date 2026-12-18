/**
 * Tests for how the request middleware treats anonymous sessions: no hint
 * cookie, no appearance lookup, no account-only routes.
 *
 * @module middleware/__tests__/anonymous-session
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('astro:middleware', () => ({
  defineMiddleware: (fn: unknown) => fn,
}))
vi.mock('@lib/monitoring/sentry', () => ({ initAstroSentry: vi.fn() }))
vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgres://test:test@localhost/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
  },
}))

const { resolveAuthActor, getLook } = vi.hoisted(() => ({
  resolveAuthActor: vi.fn(),
  getLook: vi.fn(),
}))
vi.mock('@lib/cache/client', () => ({
  redis: { eval: vi.fn().mockResolvedValue([1, 60]) },
}))
vi.mock('@auth/middleware', () => ({ resolveAuthActor }))
vi.mock('@user/services/user-appearance', () => ({
  userAppearanceService: { getLook },
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}))

import { onRequest } from '../auth-middleware'

type Middleware = (ctx: unknown, next: () => unknown) => Promise<unknown>

const SESSION = 'better-auth.session_token=tok'
const anonymous = { id: 'a1', isAnonymous: true }
const account = { id: 'u1', isAnonymous: false }

const ctx = (pathname: string, cookie: string | null, method = 'GET') => ({
  url: new URL(`http://localhost:4321${pathname}`),
  request: new Request(`http://localhost:4321${pathname}`, {
    method,
    headers: cookie ? { cookie } : {},
  }),
  locals: {} as Record<string, unknown>,
})

const run = (
  context: ReturnType<typeof ctx>,
  response: () => Response = () => new Response('ok')
) => (onRequest as Middleware)(context, response) as Promise<Response>

const hintCookies = (response: Response) =>
  response.headers
    .getSetCookie()
    .filter((c) => c.startsWith('anidev_signed_in'))

beforeEach(() => {
  vi.clearAllMocks()
  getLook.mockResolvedValue({ themeCss: '', themeMode: 'dark', account: null })
})

describe('anonymous session hint cookie', () => {
  it('does not set the hint when the anonymous endpoint issues the session', async () => {
    const response = await run(
      ctx('/api/auth/anonymous', null, 'POST'),
      () =>
        new Response('{}', {
          headers: { 'set-cookie': 'better-auth.session_token=abc; Path=/' },
        })
    )
    expect(hintCookies(response)).toEqual([])
  })

  it('does not add the hint for an anonymous session on a later request', async () => {
    resolveAuthActor.mockResolvedValue({
      user: anonymous,
      session: { id: 's' },
    })
    const response = await run(ctx('/api/user/queue', SESSION))
    expect(hintCookies(response)).toEqual([])
  })

  it('clears a stale hint when the session is anonymous', async () => {
    resolveAuthActor.mockResolvedValue({
      user: anonymous,
      session: { id: 's' },
    })
    const response = await run(
      ctx('/api/user/queue', `${SESSION}; anidev_signed_in=1`)
    )
    expect(hintCookies(response)).toEqual([
      'anidev_signed_in=; Path=/; Max-Age=0; SameSite=Lax',
    ])
  })

  it('still sets the hint when a real account signs in', async () => {
    const response = await run(
      ctx('/api/auth/login', SESSION, 'POST'),
      () =>
        new Response('{}', {
          headers: { 'set-cookie': 'better-auth.session_token=new; Path=/' },
        })
    )
    expect(hintCookies(response)).toEqual([
      'anidev_signed_in=1; Path=/; SameSite=Lax',
    ])
  })

  it('still adds the hint for a real account that lacks it', async () => {
    resolveAuthActor.mockResolvedValue({ user: account, session: { id: 's' } })
    const response = await run(ctx('/api/user/queue', SESSION))
    expect(hintCookies(response)).toHaveLength(1)
  })
})

describe('anonymous session appearance', () => {
  it('skips the appearance lookup on pages', async () => {
    resolveAuthActor.mockResolvedValue({
      user: anonymous,
      session: { id: 's' },
    })
    const context = ctx('/library', SESSION)
    await run(context)
    expect(getLook).not.toHaveBeenCalled()
    expect(context.locals.user).toEqual(anonymous)
  })

  it('keeps the appearance lookup for a real account', async () => {
    resolveAuthActor.mockResolvedValue({ user: account, session: { id: 's' } })
    await run(ctx('/library', SESSION))
    expect(getLook).toHaveBeenCalledWith('u1')
  })
})

describe('account-only routes', () => {
  it.each([
    ['PUT', '/api/auth/password'],
    ['GET', '/api/auth/sessions'],
    ['DELETE', '/api/auth/sessions/s1'],
    ['POST', '/api/auth/verify-email'],
    ['POST', '/api/auth/verify-email/send'],
    ['GET', '/api/auth/link/google'],
    ['POST', '/api/user'],
    ['PUT', '/api/user/u1'],
    ['DELETE', '/api/user/u1'],
    ['PUT', '/api/user/u1/preferences'],
    ['PUT', '/api/user/u1/avatar'],
    ['POST', '/api/user/lists/import'],
  ])('rejects an anonymous session on %s %s with 401', async (method, path) => {
    resolveAuthActor.mockResolvedValue({
      user: anonymous,
      session: { id: 's' },
    })
    const next = vi.fn(() => new Response('ok'))
    const response = (await (onRequest as Middleware)(
      ctx(path, SESSION, method),
      next
    )) as Response

    expect(response.status).toBe(401)
    expect((await response.json()).code).toBe('AUTH_REQUIRED')
    expect(next).not.toHaveBeenCalled()
  })

  it.each([
    ['PUT', '/api/user/watch-progress'],
    ['GET', '/api/user/u1'],
    ['PUT', '/api/user/manga-progress'],
    ['POST', '/api/user/import-local'],
    ['GET', '/api/user/me'],
    ['PUT', '/api/user/lists'],
    ['POST', '/api/user/playlists'],
    ['PUT', '/api/user/queue'],
    ['GET', '/api/user/continue'],
    ['POST', '/api/search-history'],
    ['POST', '/api/auth/logout'],
  ])('lets an anonymous session through on %s %s', async (method, path) => {
    resolveAuthActor.mockResolvedValue({
      user: anonymous,
      session: { id: 's' },
    })
    const next = vi.fn(() => new Response('ok'))
    const response = (await (onRequest as Middleware)(
      ctx(path, SESSION, method),
      next
    )) as Response

    expect(response.status).toBe(200)
    expect(next).toHaveBeenCalled()
  })

  it('lets a real account through account-only routes', async () => {
    resolveAuthActor.mockResolvedValue({ user: account, session: { id: 's' } })
    const next = vi.fn(() => new Response('ok'))
    const response = (await (onRequest as Middleware)(
      ctx('/api/auth/password', SESSION, 'PUT'),
      next
    )) as Response

    expect(response.status).toBe(200)
  })
})

describe('account-only routes: encoded spellings', () => {
  it.each([
    ['GET', '/api/auth/s%65ssions'],
    ['PUT', '/api/auth/passw%6Frd'],
    ['PATCH', '/api/user/%75%31'],
    ['PATCH', '/api/user/u1/pref%65rences'],
    ['PUT', '//api/auth/password'],
    ['PUT', '/API/auth/password/'],
  ])('rejects an anonymous session on %s %s with 401', async (method, path) => {
    resolveAuthActor.mockResolvedValue({
      user: anonymous,
      session: { id: 's' },
    })
    const next = vi.fn(() => new Response('ok'))
    const response = (await (onRequest as Middleware)(
      ctx(path, SESSION, method),
      next
    )) as Response

    expect(response.status).toBe(401)
    expect(next).not.toHaveBeenCalled()
  })

  it('answers 400 to an anonymous session with a malformed path', async () => {
    resolveAuthActor.mockResolvedValue({
      user: anonymous,
      session: { id: 's' },
    })
    const next = vi.fn(() => new Response('ok'))
    const response = (await (onRequest as Middleware)(
      ctx('/api/user/%zz', SESSION, 'PATCH'),
      next
    )) as Response

    expect(response.status).toBe(400)
    expect(next).not.toHaveBeenCalled()
  })

  it('lets a real account through on an encoded account-only path', async () => {
    resolveAuthActor.mockResolvedValue({ user: account, session: { id: 's' } })
    const next = vi.fn(() => new Response('ok'))
    const response = (await (onRequest as Middleware)(
      ctx('/api/auth/s%65ssions', SESSION, 'GET'),
      next
    )) as Response

    expect(response.status).toBe(200)
  })
})
