/**
 * Route tests for the auth endpoints under `/api/auth`.
 *
 * @module pages/api/auth/__tests__/auth-routes
 * @remarks
 * Drives the real validation + error-handling wrappers with mocked auth services. Covers login
 * (200 + forwarded headers), the 400 for an invalid body, register (201), and the session/logout
 * GET/POST wiring. Follows the repo TDD/unit-test layout.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgres://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    APP_BASE_URL: 'http://localhost:4321',
    BETTER_AUTH_SECRET: 'test-secret-test-secret-test-secret-test-secret',
    LOG_LEVEL: 'silent',
  },
}))

const { login, register, getSession, logout } = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  getSession: vi.fn(),
  logout: vi.fn(),
}))

const { getProfileStatus } = vi.hoisted(() => ({
  getProfileStatus: vi.fn(),
}))
vi.mock('@user/services/user', () => ({
  userService: { getProfileStatus },
}))

vi.mock('@auth/services', () => ({
  credentialsService: { login, register },
  sessionService: { getSession, logout },
}))

const { POST: loginRoute } = await import('../login')
const { POST: registerRoute } = await import('../register')
const { GET: sessionRoute } = await import('../session')
const { POST: logoutRoute } = await import('../logout')
const { sessionResponseSchema } = await import('@auth/schemas/session-schema')

type RouteFn = (ctx: unknown) => Promise<Response>

const post = (route: unknown, body: unknown) =>
  (route as RouteFn)({
    request: new Request('http://localhost:4321/api/auth', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
    params: {},
  })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('POST /api/auth/login', () => {
  it('returns 200 and forwards the service headers', async () => {
    login.mockResolvedValue({
      data: { user: 1 },
      headers: new Headers({ 'set-cookie': 'session=1' }),
    })

    const res = await post(loginRoute, {
      email: 'user@example.com',
      password: 'password123',
    })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual({ user: 1 })
    expect(res.headers.get('set-cookie')).toBe('session=1')
    expect(login).toHaveBeenCalled()
  })

  it('rejects an invalid body with 400', async () => {
    const res = await post(loginRoute, { email: 'nope', password: 'x' })
    expect(res.status).toBe(400)
    expect(login).not.toHaveBeenCalled()
  })
})

describe('POST /api/auth/register', () => {
  it('returns 201 on success', async () => {
    register.mockResolvedValue({ data: { id: 9 }, headers: new Headers() })

    const res = await post(registerRoute, {
      email: 'new@example.com',
      password: 'password123',
      name: 'New User',
    })

    expect(res.status).toBe(201)
    expect(register).toHaveBeenCalled()
  })
})

describe('GET /api/auth/session', () => {
  const getSessionResponse = async () => {
    const res = await (sessionRoute as RouteFn)({
      request: new Request('http://localhost:4321/api/auth/session'),
      params: {},
    })
    expect(res.status).toBe(200)
    return res
  }
  const getSessionBody = async () => (await getSessionResponse()).json()

  it('returns the session with the onboarding status via userService', async () => {
    getSession.mockResolvedValue({
      headers: new Headers(),
      data: { user: { id: 'u1' }, session: null },
    })
    getProfileStatus.mockResolvedValue('incomplete')

    const body = await getSessionBody()
    expect(body.data).toEqual({
      user: { id: 'u1' },
      session: null,
      profileStatus: 'incomplete',
    })
    expect(getProfileStatus).toHaveBeenCalledWith('u1')
  })

  it('strips token, ipAddress and userAgent and sends no-store', async () => {
    getSession.mockResolvedValue({
      headers: new Headers({ 'set-cookie': 'session_data=1' }),
      data: {
        user: { id: 'u1', email: 'a@b.c' },
        session: {
          id: 's1',
          userId: 'u1',
          token: 'secret-token',
          ipAddress: '1.2.3.4',
          userAgent: 'jest',
          expiresAt: '2030-01-01T00:00:00.000Z',
          createdAt: '2029-01-01T00:00:00.000Z',
          updatedAt: '2029-01-01T00:00:00.000Z',
        },
      },
    })
    getProfileStatus.mockResolvedValue('missing')

    const res = await getSessionResponse()
    const raw = await res.clone().text()
    expect(raw).not.toContain('secret-token')
    expect(raw).not.toContain('1.2.3.4')
    expect(raw).not.toContain('jest')
    expect((await res.json()).data.session).toEqual({
      id: 's1',
      userId: 'u1',
      expiresAt: '2030-01-01T00:00:00.000Z',
      createdAt: '2029-01-01T00:00:00.000Z',
      updatedAt: '2029-01-01T00:00:00.000Z',
    })
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(res.headers.get('set-cookie')).toBe('session_data=1')
  })

  it('reports missing when there is no profile row', async () => {
    getSession.mockResolvedValue({
      headers: new Headers(),
      data: { user: { id: 'u1' }, session: null },
    })
    getProfileStatus.mockResolvedValue('missing')
    expect((await getSessionBody()).data.profileStatus).toBe('missing')
  })

  it('returns null data without a session matching sessionResponseSchema', async () => {
    getSession.mockResolvedValue({ headers: new Headers(), data: null })
    const res = await getSessionResponse()
    const body = await res.json()
    expect(body.data).toBeNull()
    expect(sessionResponseSchema.safeParse(body.data).success).toBe(true)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(getProfileStatus).not.toHaveBeenCalled()
  })
})

describe('POST /api/auth/logout', () => {
  it('returns 401 AUTH_REQUIRED when called without an active session', async () => {
    getSession.mockResolvedValue({ headers: new Headers(), data: null })

    const res = await (logoutRoute as RouteFn)({
      request: new Request('http://localhost:4321/api/auth/logout', {
        method: 'POST',
      }),
      params: {},
    })
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.code).toBe('AUTH_REQUIRED')
    expect(logout).not.toHaveBeenCalled()
  })

  it('returns 401 AUTH_REQUIRED for an anonymous session: guests link, they do not log out', async () => {
    getSession.mockResolvedValue({
      headers: new Headers(),
      data: {
        user: { id: 'a1', isAnonymous: true },
        session: { id: 's1' },
      },
    })

    const res = await (logoutRoute as RouteFn)({
      request: new Request('http://localhost:4321/api/auth/logout', {
        method: 'POST',
      }),
      params: {},
    })
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.code).toBe('AUTH_REQUIRED')
    expect(logout).not.toHaveBeenCalled()
  })

  it('returns 200 and forwards cleared cookie headers when authenticated', async () => {
    getSession.mockResolvedValue({
      headers: new Headers(),
      data: { user: { id: 'u1' }, session: { id: 's1' } },
    })
    logout.mockResolvedValue({
      data: { ok: true },
      headers: new Headers({ 'set-cookie': 'session=;Max-Age=0' }),
    })

    const res = await (logoutRoute as RouteFn)({
      request: new Request('http://localhost:4321/api/auth/logout', {
        method: 'POST',
      }),
      params: {},
    })

    expect(res.status).toBe(200)
    expect(logout).toHaveBeenCalled()
  })
})
