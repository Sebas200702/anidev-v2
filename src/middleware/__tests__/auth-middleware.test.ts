/**
 * Tests for the request session middleware (`onRequest`).
 *
 * @module middleware/__tests__/auth-middleware
 * @remarks
 * Mocks the `astro:middleware` virtual module, the public-route allowlist, the actor resolver, and
 * Sentry init. Covers the login bypass, the no-cookie fast path, actor population, and the
 * clear-on-unauthenticated-private-route rule. Follows the repo TDD/unit-test layout.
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

const { resolveAuthActor, isPublicRoute, getLook } = vi.hoisted(() => ({
  resolveAuthActor: vi.fn(),
  isPublicRoute: vi.fn(),
  getLook: vi.fn(),
}))
const { redis } = vi.hoisted(() => ({
  redis: {
    eval: vi.fn().mockResolvedValue([1, 60]),
    incr: vi.fn().mockResolvedValue(1),
    expire: vi.fn().mockResolvedValue(1),
    ttl: vi.fn().mockResolvedValue(60),
    get: vi.fn().mockResolvedValue(null),
    connect: vi.fn().mockResolvedValue(undefined),
  },
}))
vi.mock('@lib/cache/client', () => ({ redis }))

vi.mock('@auth/middleware', () => ({ resolveAuthActor }))
vi.mock('@config/public-routes', () => ({ isPublicRoute }))
vi.mock('@user/services/user-appearance', () => ({
  userAppearanceService: { getLook },
}))

const { loggerInfo } = vi.hoisted(() => ({ loggerInfo: vi.fn() }))
vi.mock('@utils/logger-util', () => ({
  logger: { info: loggerInfo, warn: vi.fn(), error: vi.fn() },
}))

import { resetMemoryRateLimiter } from '@middleware/rate-limit'
import { onRequest } from '@middleware/auth-middleware'

type Middleware = (ctx: unknown, next: () => unknown) => Promise<unknown>

const next = vi.fn(() => 'next-result')

const ctx = (pathname: string, cookie: string | null) => ({
  url: new URL(`http://localhost:4321${pathname}`),
  request: new Request(`http://localhost:4321${pathname}`, {
    headers: cookie ? { cookie } : {},
  }),
  locals: {} as Record<string, unknown>,
})

beforeEach(() => {
  vi.clearAllMocks()
  resetMemoryRateLimiter()
  redis.eval.mockResolvedValue([1, 60])
  getLook.mockResolvedValue({ themeCss: '', themeMode: 'dark' })
})

describe('onRequest', () => {
  it('adds a Server-Timing header with the app entry', async () => {
    const response = (await (onRequest as Middleware)(
      ctx('/api/anime', null),
      () => new Response('ok')
    )) as Response

    expect(response.headers.get('Server-Timing')).toMatch(/^app;dur=\d+\.\d$/)
  })

  it('edge-caches catalog HTML for both anonymous and signed-in requests and skips session resolution', async () => {
    const page = () =>
      new Response('<html></html>', {
        headers: { 'content-type': 'text/html' },
      })

    const anonymous = (await (onRequest as Middleware)(
      ctx('/', null),
      page
    )) as Response
    const signedInHomeCtx = ctx('/', 'better-auth.session_token=abc')
    const signedInHome = (await (onRequest as Middleware)(
      signedInHomeCtx,
      page
    )) as Response
    const signedInAnimeCtx = ctx('/anime/1', 'better-auth.session_token=abc')
    const signedInAnime = (await (onRequest as Middleware)(
      signedInAnimeCtx,
      page
    )) as Response

    expect(anonymous.headers.get('Cache-Control')).toContain('s-maxage=3600')
    expect(signedInHome.headers.get('Cache-Control')).toContain('s-maxage=3600')
    expect(signedInAnime.headers.get('Cache-Control')).toContain(
      's-maxage=3600'
    )
    expect(signedInHomeCtx.locals.user).toBeNull()
    expect(signedInAnimeCtx.locals.user).toBeNull()
    expect(resolveAuthActor).not.toHaveBeenCalled()
    expect(getLook).not.toHaveBeenCalled()
  })

  it.each(['/search/anime', '/onboarding/profile', '/manga/1/chapter/1'])(
    'resolves session and stamps private, no-cache for signed-in %s',
    async (pathname) => {
      const page = () =>
        new Response('<html></html>', {
          headers: { 'content-type': 'text/html' },
        })
      resolveAuthActor.mockResolvedValue({
        user: { id: 'u1' },
        session: { id: 's1' },
      })
      getLook.mockResolvedValue({
        themeCss: ':root{}',
        themeMode: 'light',
        avatar: '/media/a.webp',
      })
      const context = ctx(pathname, 'better-auth.session_token=abc')

      const response = (await (onRequest as Middleware)(
        context,
        page
      )) as Response

      expect(resolveAuthActor).toHaveBeenCalled()
      expect(getLook).toHaveBeenCalledWith('u1')
      expect(context.locals.user).toEqual({ id: 'u1' })
      expect(response.headers.get('Cache-Control')).toBe('private, no-cache')
    }
  )

  it('resolves session and does not public-cache manga detail with manga-language cookie', async () => {
    const page = () =>
      new Response('<html></html>', {
        headers: { 'content-type': 'text/html' },
      })
    resolveAuthActor.mockResolvedValue({
      user: { id: 'u1' },
      session: { id: 's1' },
    })
    const context = ctx(
      '/manga/1/slug',
      'better-auth.session_token=abc; manga-language=en'
    )

    const response = (await (onRequest as Middleware)(
      context,
      page
    )) as Response

    expect(resolveAuthActor).toHaveBeenCalled()
    expect(context.locals.user).toEqual({ id: 'u1' })
    expect(response.headers.get('Cache-Control')).toBe('private, no-cache')
  })

  it('clears the session and skips resolution on login', async () => {
    const context = ctx('/api/auth/login', 'better-auth.session_token=abc')

    await (onRequest as Middleware)(context, next)

    expect(context.locals.user).toBeNull()
    expect(context.locals.session).toBeNull()
    expect(resolveAuthActor).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalled()
  })

  it('clears the session when there is no auth cookie', async () => {
    const context = ctx('/api/anime', null)

    await (onRequest as Middleware)(context, next)

    expect(context.locals.user).toBeNull()
    expect(resolveAuthActor).not.toHaveBeenCalled()
  })

  it.each([
    '/media/a.png',
    '/api/health',
    '/api/health/readiness',
    '/showcase',
    '/og/anime/1.png',
  ])('skips session resolution on %s', async (pathname) => {
    const context = ctx(pathname, 'better-auth.session_token=abc')

    await (onRequest as Middleware)(context, next)

    expect(resolveAuthActor).not.toHaveBeenCalled()
    expect(context.locals.user).toBeNull()
  })

  it('rate-limits /media hits in-process without calling Redis eval', async () => {
    const context = ctx('/media/anime/1/poster/large', null)

    await (onRequest as Middleware)(context, () => new Response('ok'))

    expect(redis.eval).not.toHaveBeenCalled()
  })

  it('does not treat lookalike cookies as a session', async () => {
    const context = ctx('/dashboard', 'x_session_token=abc; a=session_token=b')

    await (onRequest as Middleware)(context, next)

    expect(resolveAuthActor).not.toHaveBeenCalled()
  })

  it('resolves the session for the real Better Auth cookie name', async () => {
    resolveAuthActor.mockResolvedValue({ user: null, session: null })
    isPublicRoute.mockReturnValue(true)
    const context = ctx('/dashboard', 'a=1; better-auth.session_token=abc')

    await (onRequest as Middleware)(context, next)

    expect(resolveAuthActor).toHaveBeenCalled()
  })

  it('populates locals from the resolved actor', async () => {
    resolveAuthActor.mockResolvedValue({
      user: { id: 1 },
      session: { id: 's' },
    })
    const context = ctx('/dashboard', 'better-auth.session_token=abc')

    await (onRequest as Middleware)(context, next)

    expect(context.locals.user).toEqual({ id: 1 })
    expect(context.locals.session).toEqual({ id: 's' })
  })

  it('clears the session for an unauthenticated private route', async () => {
    resolveAuthActor.mockResolvedValue({ user: null, session: null })
    isPublicRoute.mockReturnValue(false)
    const context = ctx('/dashboard', 'better-auth.session_token=abc')

    await (onRequest as Middleware)(context, next)

    expect(isPublicRoute).toHaveBeenCalledWith('/dashboard')
    expect(context.locals.user).toBeNull()
  })
})

describe('onRequest x-request-id', () => {
  const run = async (id: string) => {
    const context = ctx('/api/anime', null)
    const headers = new Headers({ 'x-request-id': id })
    context.request = new Request('http://localhost:4321/api/anime', {
      headers,
    })
    await (onRequest as Middleware)(context, next)
    return context.locals.requestId
  }

  it('keeps a well-formed inbound id', async () => {
    await expect(run('abc-123_X.y')).resolves.toBe('abc-123_X.y')
  })

  it.each(['bad id with spaces', 'a'.repeat(65), 'evil;<script>'])(
    'replaces the malformed id %s',
    async (id) => {
      const result = await run(id)
      expect(result).not.toBe(id)
      expect(result).toMatch(/^[0-9a-f-]{36}$/)
    }
  )
})

describe('onRequest access logging', () => {
  it('emits one structured access line correlated by requestId', async () => {
    resolveAuthActor.mockResolvedValue({ user: null, session: null })
    isPublicRoute.mockReturnValue(true)
    const context = ctx('/api/anime', null)
    const response = new Response(JSON.stringify({}), {
      headers: { 'Content-Type': 'application/json' },
    })
    const nextWithResponse = vi.fn(async () => response)

    const result = (await (onRequest as Middleware)(
      context,
      nextWithResponse
    )) as Response

    expect(context.locals.requestId).toEqual(expect.any(String))
    expect(result.headers.get('x-request-id')).toBe(context.locals.requestId)
    expect(loggerInfo).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: context.locals.requestId,
        method: 'GET',
        route: '/api/anime',
        status: 200,
        actor: 'anonymous',
        durationMs: expect.any(Number),
      }),
      'request'
    )
  })

  it('marks authenticated actors as user', async () => {
    resolveAuthActor.mockResolvedValue({
      user: { id: 1 },
      session: { id: 's' },
    })
    const context = ctx('/dashboard', 'better-auth.session_token=abc')

    await (onRequest as Middleware)(context, next)

    expect(loggerInfo).toHaveBeenCalledWith(
      expect.objectContaining({ actor: 'user' }),
      'request'
    )
  })
})

describe('onRequest session hint cookie', () => {
  it('appends anidev_signed_in=1 when a login/OAuth response sets session_token', async () => {
    const context = ctx('/api/auth/login', null)
    const loginResponse = () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          'content-type': 'application/json',
          'set-cookie': 'better-auth.session_token=tok123; Path=/; HttpOnly',
        },
      })

    const res = (await (onRequest as Middleware)(
      context,
      loginResponse
    )) as Response

    const cookies = res.headers.getSetCookie()
    expect(cookies).toContain(
      'better-auth.session_token=tok123; Path=/; HttpOnly'
    )
    expect(cookies).toContain('anidev_signed_in=1; Path=/; SameSite=Lax')
  })

  it('adds Secure attribute over HTTPS when setting the hint cookie', async () => {
    const context = {
      url: new URL('https://anidev.app/api/auth/callback/google'),
      request: new Request('https://anidev.app/api/auth/callback/google'),
      locals: {} as Record<string, unknown>,
    }
    const oauthResponse = () =>
      new Response(null, {
        status: 302,
        headers: {
          location: '/',
          'set-cookie':
            '__Secure-better-auth.session_token=tok123; Path=/; HttpOnly; Secure',
        },
      })

    const res = (await (onRequest as Middleware)(
      context,
      oauthResponse
    )) as Response

    expect(res.headers.getSetCookie()).toContain(
      'anidev_signed_in=1; Path=/; SameSite=Lax; Secure'
    )
  })

  it.each([
    [
      'appends anidev_signed_in=1 on an authenticated non-catalog route when hint is missing',
      'better-auth.session_token=tok123',
      (cookies: string[]) =>
        expect(cookies).toContain('anidev_signed_in=1; Path=/; SameSite=Lax'),
    ],
    [
      'does not re-send anidev_signed_in when authenticated user already has the hint',
      'better-auth.session_token=tok123; anidev_signed_in=1',
      (cookies: string[]) => expect(cookies).toEqual([]),
    ],
  ])('%s', async (_title, cookie, assertCookies) => {
    resolveAuthActor.mockResolvedValue({
      user: { id: 'u1' },
      session: { id: 's1' },
    })
    const ok = () =>
      new Response(JSON.stringify({ data: {} }), {
        headers: { 'content-type': 'application/json' },
      })

    const res = (await (onRequest as Middleware)(
      ctx('/api/user/me', cookie),
      ok
    )) as Response

    assertCookies(res.headers.getSetCookie())
  })

  it('clears anidev_signed_in when session is expired on a checked route', async () => {
    resolveAuthActor.mockResolvedValue({ user: null, session: null })
    isPublicRoute.mockReturnValue(true)
    const context = ctx(
      '/api/user/me',
      'better-auth.session_token=expired; anidev_signed_in=1'
    )
    const ok = () =>
      new Response(JSON.stringify({ data: null }), {
        headers: { 'content-type': 'application/json' },
      })

    const res = (await (onRequest as Middleware)(context, ok)) as Response

    expect(res.headers.getSetCookie()).toContain(
      'anidev_signed_in=; Path=/; Max-Age=0; SameSite=Lax'
    )
  })

  it('clears anidev_signed_in when hint is present without any auth cookie on /api/user/me', async () => {
    const context = ctx('/api/user/me', 'anidev_signed_in=1')
    const ok = () =>
      new Response(JSON.stringify({ data: null }), {
        headers: { 'content-type': 'application/json' },
      })

    const res = (await (onRequest as Middleware)(context, ok)) as Response

    expect(res.headers.getSetCookie()).toContain(
      'anidev_signed_in=; Path=/; Max-Age=0; SameSite=Lax'
    )
  })

  it('clears anidev_signed_in when logout clears session_token', async () => {
    resolveAuthActor.mockResolvedValue({
      user: { id: 'u1' },
      session: { id: 's1' },
    })
    const context = ctx(
      '/api/auth/logout',
      'better-auth.session_token=tok123; anidev_signed_in=1'
    )
    const logoutResponse = () =>
      new Response(JSON.stringify({ ok: true }), {
        headers: {
          'content-type': 'application/json',
          'set-cookie': 'better-auth.session_token=; Path=/; Max-Age=0',
        },
      })

    const res = (await (onRequest as Middleware)(
      context,
      logoutResponse
    )) as Response

    expect(res.headers.getSetCookie()).toContain(
      'anidev_signed_in=; Path=/; Max-Age=0; SameSite=Lax'
    )
  })

  it.each(['/', '/anime/1'])(
    'never appends Set-Cookie on cacheable catalog HTML %s',
    async (pathname) => {
      const page = () =>
        new Response('<html></html>', {
          headers: { 'content-type': 'text/html' },
        })

      const withSessionOnly = (await (onRequest as Middleware)(
        ctx(pathname, 'better-auth.session_token=tok123'),
        page
      )) as Response
      const withHintOnly = (await (onRequest as Middleware)(
        ctx(pathname, 'anidev_signed_in=1'),
        page
      )) as Response

      expect(withSessionOnly.headers.getSetCookie()).toEqual([])
      expect(withSessionOnly.headers.get('Cache-Control')).toContain(
        's-maxage=3600'
      )
      expect(withHintOnly.headers.getSetCookie()).toEqual([])
      expect(withHintOnly.headers.get('Cache-Control')).toContain(
        's-maxage=3600'
      )
    }
  )
})

describe('party lobby with a room code', () => {
  const COOKIE = 'better-auth.session_token=abc'

  it('resolves the session: the code redirect depends on the visitor', async () => {
    resolveAuthActor.mockResolvedValue({ user: null, session: null })
    isPublicRoute.mockReturnValue(true)

    await (onRequest as unknown as Middleware)(
      ctx('/party?code=ABC123', COOKIE),
      next
    )

    expect(resolveAuthActor).toHaveBeenCalledOnce()
  })

  it('skips the session on the plain lobby', async () => {
    await (onRequest as unknown as Middleware)(ctx('/party', COOKIE), next)

    expect(resolveAuthActor).not.toHaveBeenCalled()
  })
})
