/**
 * Defense in depth for the anonymous gate: every account-only handler refuses
 * an anonymous session itself, even when the middleware gate is bypassed.
 *
 * @module pages/api/user/__tests__/account-only-handlers
 * @remarks Services are empty stubs: reaching one of them is a failure.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))
vi.mock('@auth/services/account-security', () => ({
  accountSecurityService: {},
}))
vi.mock('@auth/services/email-verification', () => ({
  emailVerificationService: {},
}))
vi.mock('@auth/services/social-sign-in', () => ({ socialSignInService: {} }))
vi.mock('@user/services', () => ({ listImportService: {}, userService: {} }))
vi.mock('@user/services/user', () => ({ userService: {} }))
vi.mock('@user/services/user-preferences', () => ({
  userPreferencesService: {},
}))
vi.mock('@user/services/profile-image', () => ({ profileImageService: {} }))
vi.mock('@lib/storage', () => ({ isStorageEnabled: () => true }))
vi.mock('@middleware/rate-limit', () => ({
  enforceRateLimit: vi.fn(),
  IMPORT_RATE_LIMIT: 5,
}))

type RouteFn = (ctx: unknown) => Promise<Response>

const password = await import('@/pages/api/auth/password')
const sessions = await import('@/pages/api/auth/sessions/index')
const session = await import('@/pages/api/auth/sessions/[sessionId]')
const verify = await import('@/pages/api/auth/verify-email/index')
const verifySend = await import('@/pages/api/auth/verify-email/send')
const link = await import('@/pages/api/auth/link/[provider]')
const users = await import('@/pages/api/user/index')
const listImport = await import('@/pages/api/user/lists/import')
const profile = await import('@/pages/api/user/[userId]')
const preferences = await import('@/pages/api/user/[userId]/preferences')
const avatar = await import('@/pages/api/user/[userId]/avatar')
const character = await import('@/pages/api/user/[userId]/avatar/character')
const banner = await import('@/pages/api/user/[userId]/banner')
const anime = await import('@/pages/api/user/[userId]/banner/anime')

const anonymous = {
  user: { id: 'a1', isAnonymous: true },
  session: { id: 's' },
}

interface Case {
  name: string
  route: unknown
  method: string
  params?: Record<string, string>
  body?: unknown
}

const CASES: Case[] = [
  {
    name: 'PUT /api/auth/password',
    route: password.PUT,
    method: 'PUT',
    body: { newPassword: 'a-long-enough-password' },
  },
  {
    name: 'DELETE /api/auth/sessions',
    route: sessions.DELETE,
    method: 'DELETE',
  },
  {
    name: 'DELETE /api/auth/sessions/:id',
    route: session.DELETE,
    method: 'DELETE',
    params: { sessionId: 's2' },
  },
  {
    name: 'POST /api/auth/verify-email',
    route: verify.POST,
    method: 'POST',
    body: { code: '123456' },
  },
  {
    name: 'POST /api/auth/verify-email/send',
    route: verifySend.POST,
    method: 'POST',
  },
  {
    name: 'POST /api/auth/link/:provider',
    route: link.POST,
    method: 'POST',
    params: { provider: 'google' },
  },
  {
    name: 'DELETE /api/auth/link/:provider',
    route: link.DELETE,
    method: 'DELETE',
    params: { provider: 'google' },
  },
  {
    name: 'POST /api/user',
    route: users.POST,
    method: 'POST',
    body: { name: 'Ada', lastName: 'Lovelace', gender: 'female' },
  },
  {
    name: 'POST /api/user/lists/import',
    route: listImport.POST,
    method: 'POST',
    body: { provider: 'anilist', username: 'alice' },
  },
  {
    name: 'PATCH /api/user/:id',
    route: profile.PATCH,
    method: 'PATCH',
    params: { userId: 'a1' },
    body: { name: 'Grace' },
  },
  {
    name: 'PATCH /api/user/:id/preferences',
    route: preferences.PATCH,
    method: 'PATCH',
    params: { userId: 'a1' },
    body: { fanaticLevel: 'low' },
  },
  {
    name: 'PUT /api/user/:id/avatar',
    route: avatar.PUT,
    method: 'PUT',
    params: { userId: 'a1' },
  },
  {
    name: 'DELETE /api/user/:id/avatar',
    route: avatar.DELETE,
    method: 'DELETE',
    params: { userId: 'a1' },
  },
  {
    name: 'PUT /api/user/:id/avatar/character',
    route: character.PUT,
    method: 'PUT',
    params: { userId: 'a1' },
    body: { characterId: 1 },
  },
  {
    name: 'PUT /api/user/:id/banner',
    route: banner.PUT,
    method: 'PUT',
    params: { userId: 'a1' },
  },
  {
    name: 'DELETE /api/user/:id/banner',
    route: banner.DELETE,
    method: 'DELETE',
    params: { userId: 'a1' },
  },
  {
    name: 'PUT /api/user/:id/banner/anime',
    route: anime.PUT,
    method: 'PUT',
    params: { userId: 'a1' },
    body: { animeId: 1 },
  },
]

describe('account-only handlers refuse an anonymous session', () => {
  it.each(CASES)('$name answers 401', async (c) => {
    const response = await (c.route as RouteFn)({
      request: new Request('http://localhost:4321/x', {
        method: c.method,
        headers: { 'content-type': 'application/json' },
        body: c.body === undefined ? undefined : JSON.stringify(c.body),
      }),
      params: c.params ?? {},
      locals: anonymous,
    })

    expect(response.status).toBe(401)
    expect((await response.json()).code).toBe('AUTH_REQUIRED')
  })
})
