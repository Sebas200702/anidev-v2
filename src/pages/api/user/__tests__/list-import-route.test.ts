/**
 * Route tests for `POST /api/user/lists/import`.
 *
 * @module pages/api/user/__tests__/list-import-route
 * @remarks Real validation, auth gate, error handling and response schema; only the import service is mocked.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUserRouteCaller } from './route-caller'

vi.mock('@config/env', async () => ({
  env: (await import('@shared/__tests__/helpers/test-env')).TEST_ENV,
}))

const { importList } = vi.hoisted(() => ({ importList: vi.fn() }))
vi.mock('@user/services', () => ({ listImportService: { importList } }))

const { enforceRateLimit } = vi.hoisted(() => ({ enforceRateLimit: vi.fn() }))
vi.mock('@middleware/rate-limit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@middleware/rate-limit')>()),
  enforceRateLimit,
}))

const { POST } = await import('@/pages/api/user/lists/import')
const call = createUserRouteCaller('/api/user/lists/import')

const summary = {
  provider: 'anilist',
  username: 'alice',
  fetched: 10,
  created: 6,
  updated: 2,
  skipped: 1,
  unmatched: 1,
  truncated: false,
}

beforeEach(() => {
  vi.clearAllMocks()
  enforceRateLimit.mockResolvedValue({ allowed: true, retryAfter: 0 })
})

describe('POST /api/user/lists/import', () => {
  it('returns the summary with no-store caching', async () => {
    importList.mockResolvedValue(summary)

    const res = await call(POST, {
      method: 'POST',
      body: { provider: 'anilist', username: ' alice ' },
    })
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toEqual(summary)
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(importList).toHaveBeenCalledWith('u1', {
      provider: 'anilist',
      username: 'alice',
    })
    expect(enforceRateLimit).toHaveBeenCalledWith(['rl:import:user:u1'], 5)
  })

  it('answers 429 RATE_LIMITED with Retry-After when the user bucket is exhausted', async () => {
    enforceRateLimit.mockResolvedValue({ allowed: false, retryAfter: 42 })

    const res = await call(POST, {
      method: 'POST',
      body: { provider: 'anilist', username: 'alice' },
    })

    expect(res.status).toBe(429)
    expect((await res.json()).code).toBe('RATE_LIMITED')
    expect(res.headers.get('Retry-After')).toBe('42')
    expect(importList).not.toHaveBeenCalled()
  })

  it('rejects anonymous callers with 401', async () => {
    const res = await call(POST, {
      method: 'POST',
      body: { provider: 'anilist', username: 'alice' },
      locals: {},
    })

    expect(res.status).toBe(401)
    expect(importList).not.toHaveBeenCalled()
    expect(enforceRateLimit).not.toHaveBeenCalled()
  })

  it.each([
    [{ provider: 'kitsu', username: 'alice' }],
    [{ provider: 'mal', username: 'a' }],
    [{ provider: 'mal', username: 'has space' }],
    [{ provider: 'mal', username: 'alice', extra: true }],
    [{ provider: 'mal' }],
  ])('rejects invalid body %j with 400', async (body) => {
    const res = await call(POST, { method: 'POST', body })

    expect(res.status).toBe(400)
    expect((await res.json()).code).toBe('VALIDATION_ERROR')
    expect(importList).not.toHaveBeenCalled()
  })

  it.each([
    ['ab', 200],
    ['a'.repeat(20), 200],
    ['a'.repeat(21), 400],
  ])('username of %j chars: status %i', async (username, status) => {
    importList.mockResolvedValue(summary)

    const res = await call(POST, {
      method: 'POST',
      body: { provider: 'mal', username },
    })

    expect(res.status).toBe(status)
  })

  it('maps IMPORT_USER_NOT_FOUND to 404', async () => {
    const { importUserNotFound } = await import('@user/errors')
    importList.mockRejectedValue(importUserNotFound('anilist', 'ghost'))

    const res = await call(POST, {
      method: 'POST',
      body: { provider: 'anilist', username: 'ghost' },
    })

    expect(res.status).toBe(404)
    expect((await res.json()).code).toBe('IMPORT_USER_NOT_FOUND')
  })

  it('maps PROVIDER_NOT_CONFIGURED to 404', async () => {
    const { listImportProviderNotConfigured } = await import('@user/errors')
    importList.mockRejectedValue(listImportProviderNotConfigured('mal'))

    const res = await call(POST, {
      method: 'POST',
      body: { provider: 'mal', username: 'bob' },
    })

    expect(res.status).toBe(404)
    expect((await res.json()).code).toBe('PROVIDER_NOT_CONFIGURED')
  })

  it('maps an upstream failure to 503', async () => {
    const { listImportUpstreamError } = await import('@user/errors')
    importList.mockRejectedValue(listImportUpstreamError('anilist', 'timeout'))

    const res = await call(POST, {
      method: 'POST',
      body: { provider: 'anilist', username: 'alice' },
    })

    expect(res.status).toBe(503)
    expect(res.headers.get('Retry-After')).toBeTruthy()
    expect((await res.json()).code).toBe('EXTERNAL_API_ERROR')
  })
})
