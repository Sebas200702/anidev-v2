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

const { resolveAuthActor, isPublicRoute } = vi.hoisted(() => ({
  resolveAuthActor: vi.fn(),
  isPublicRoute: vi.fn(),
}))
const { redis } = vi.hoisted(() => ({
  redis: {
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

const { loggerInfo } = vi.hoisted(() => ({ loggerInfo: vi.fn() }))
vi.mock('@utils/logger-util', () => ({
  logger: { info: loggerInfo, warn: vi.fn(), error: vi.fn() },
}))

import { onRequest } from '../auth-middleware'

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
})

describe('onRequest', () => {
  it('adds a Server-Timing header with the app entry', async () => {
    const response = (await (onRequest as Middleware)(
      ctx('/api/anime', null),
      () => new Response('ok')
    )) as Response

    expect(response.headers.get('Server-Timing')).toMatch(/^app;dur=\d+\.\d$/)
  })

  it('edge-caches anonymous catalog HTML but never a session request', async () => {
    const page = () =>
      new Response('<html></html>', {
        headers: { 'content-type': 'text/html' },
      })
    resolveAuthActor.mockResolvedValue({ user: { id: 1 }, session: {} })

    const anonymous = (await (onRequest as Middleware)(
      ctx('/', null),
      page
    )) as Response
    const signedIn = (await (onRequest as Middleware)(
      ctx('/', 'session_token=abc'),
      page
    )) as Response

    expect(anonymous.headers.get('Cache-Control')).toContain('s-maxage=3600')
    expect(signedIn.headers.get('Cache-Control')).toBe('private, no-store')
  })

  it('clears the session and skips resolution on login', async () => {
    const context = ctx('/api/auth/login', 'session_token=abc')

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
    const context = ctx(pathname, 'session_token=abc')

    await (onRequest as Middleware)(context, next)

    expect(resolveAuthActor).not.toHaveBeenCalled()
    expect(context.locals.user).toBeNull()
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
    const context = ctx('/dashboard', 'session_token=abc')

    await (onRequest as Middleware)(context, next)

    expect(context.locals.user).toEqual({ id: 1 })
    expect(context.locals.session).toEqual({ id: 's' })
  })

  it('clears the session for an unauthenticated private route', async () => {
    resolveAuthActor.mockResolvedValue({ user: null, session: null })
    isPublicRoute.mockReturnValue(false)
    const context = ctx('/dashboard', 'session_data=abc')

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
    const context = ctx('/dashboard', 'session_token=abc')

    await (onRequest as Middleware)(context, next)

    expect(loggerInfo).toHaveBeenCalledWith(
      expect.objectContaining({ actor: 'user' }),
      'request'
    )
  })
})
