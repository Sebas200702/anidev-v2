/**
 * Tests for monitoring log-capture configuration in {@link module:lib/monitoring/sentry}.
 *
 * @module lib/monitoring/__tests__/sentry
 * @remarks
 * `sentry.ts` computes `isEnabled` from `env.SENTRY_DSN` at module load. The env
 * is mocked with {@link module:@config/env} so each case swaps `SENTRY_DSN`, re-imports
 * the module, and asserts on the SDK init call. The SDKs (`@sentry/node`,
 * `@sentry/astro`) and pino integration are mocked to observe that logging is
 * enabled and the pino bridge is wired when a DSN is present, while calls no-op
 * (never invoke the SDK) when it is absent.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const sentryNodeInit = vi.fn()
const sentryAstroInit = vi.fn()
const sentryNodePino = vi.fn(() => ({ name: 'Pino' }))
const sentryAstroPino = vi.fn(() => ({ name: 'Pino' }))
const sentryBoundary = vi.fn((component) => component)

vi.mock('@sentry/node', () => ({
  init: sentryNodeInit,
  pinoIntegration: sentryNodePino,
}))

vi.mock('@sentry/astro', () => ({
  init: sentryAstroInit,
  pinoIntegration: sentryAstroPino,
}))

vi.mock('@sentry/react', () => ({
  withErrorBoundary: sentryBoundary,
}))

const mockEnv = vi.hoisted(() => ({
  NODE_ENV: 'development',
  DATABASE_URL: 'postgres://user:pass@localhost:5432/anidev',
  REDIS_URL: 'redis://localhost:6379',
  SENTRY_DSN: undefined as string | undefined,
  APP_BASE_URL: 'http://localhost:4321',
  BETTER_AUTH_SECRET: 'a'.repeat(32),
  LOG_LEVEL: 'info',
}))

vi.mock('@config/env', () => ({ env: mockEnv }))

const loadSentry = async () => {
  vi.resetModules()
  return import('@lib/monitoring/sentry')
}

beforeEach(() => {
  sentryNodeInit.mockClear()
  sentryAstroInit.mockClear()
  sentryNodePino.mockClear()
  sentryAstroPino.mockClear()
})

describe('monitoring log capture', () => {
  it('does not initialize the SDKs when SENTRY_DSN is absent', async () => {
    mockEnv.SENTRY_DSN = ''
    const { initServerSentry, initAstroSentry } = await loadSentry()

    initServerSentry()
    initAstroSentry()

    expect(sentryNodeInit).not.toHaveBeenCalled()
    expect(sentryAstroInit).not.toHaveBeenCalled()
  })

  it('disables default PII and scrubs events in the Node SDK', async () => {
    mockEnv.SENTRY_DSN = 'http://key@localhost:8080/1'
    const { initServerSentry, scrubEvent } = await loadSentry()

    initServerSentry()

    expect(sentryNodeInit).toHaveBeenCalledWith(
      expect.objectContaining({
        dataCollection: expect.objectContaining({
          userInfo: false,
          cookies: false,
        }),
        beforeSend: expect.any(Function),
      })
    )
    const scrubbed = scrubEvent({
      request: {
        headers: { cookie: 'session_token=abc', 'content-type': 'json' },
        cookies: 'session_token=abc',
      },
      user: { id: '1', email: 'user@example.com' },
    })
    expect(JSON.stringify(scrubbed)).not.toContain('session_token=abc')
    expect(JSON.stringify(scrubbed)).not.toContain('user@example.com')
    expect(scrubbed.request.headers['content-type']).toBe('json')
  })

  it('redacts object cookies, body, query, breadcrumbs, extra and user IP', async () => {
    const { scrubEvent } = await loadSentry()

    const scrubbed = scrubEvent({
      request: {
        url: 'https://anidev.app/x?token=abc',
        cookies: { 'better-auth.session_token': 'abc' },
        data: { password: 'hunter2' },
        query_string: 'token=abc',
      },
      breadcrumbs: [{ message: 'GET /x?token=abc', data: { url: '/x?t=1' } }],
      extra: { email: 'user@example.com' },
      user: { id: '1', ip_address: '1.2.3.4' },
    })

    const output = JSON.stringify(scrubbed)
    for (const leaked of ['abc', 'hunter2', 'user@example.com', '1.2.3.4'])
      expect(output).not.toContain(leaked)
    expect(scrubbed.user).toEqual({ id: '1' })
    expect(scrubbed.request.url).toBe('https://anidev.app/x')
  })

  it('scrubs sensitive log attributes and wires beforeSendLog', async () => {
    mockEnv.SENTRY_DSN = 'http://key@localhost:8080/1'
    const { initServerSentry, scrubLog } = await loadSentry()

    initServerSentry()

    expect(sentryNodeInit).toHaveBeenCalledWith(
      expect.objectContaining({ beforeSendLog: expect.any(Function) })
    )
    const log = scrubLog({
      message: 'x',
      attributes: { email: 'a@b.c', Authorization: 'Bearer t', route: '/x' },
    })
    expect(log.attributes).toEqual({
      email: '[redacted]',
      Authorization: '[redacted]',
      route: '/x',
    })
  })

  it('enables pino log capture in the Node SDK when a DSN is set', async () => {
    mockEnv.SENTRY_DSN = 'http://key@localhost:8080/1'
    const { initServerSentry } = await loadSentry()

    initServerSentry()

    expect(sentryNodeInit).toHaveBeenCalledWith(
      expect.objectContaining({
        integrations: expect.arrayContaining([{ name: 'Pino' }]),
        dsn: 'http://key@localhost:8080/1',
      })
    )
    expect(sentryNodePino).toHaveBeenCalled()
  })

  it('enables pino log capture in the Astro SDK when a DSN is set', async () => {
    mockEnv.SENTRY_DSN = 'http://key@localhost:8080/1'
    const { initAstroSentry } = await loadSentry()

    initAstroSentry()

    expect(sentryAstroInit).toHaveBeenCalledWith(
      expect.objectContaining({
        integrations: expect.arrayContaining([{ name: 'Pino' }]),
        dsn: 'http://key@localhost:8080/1',
      })
    )
    expect(sentryAstroPino).toHaveBeenCalled()
  })

  it('scrubs nothing when the event carries no PII shapes', async () => {
    const { scrubEvent } = await loadSentry()

    expect(scrubEvent({})).toEqual({})
    expect(scrubEvent({ user: null })).toEqual({ user: null })
    expect(scrubEvent({ request: { headers: 'not-an-object' } })).toEqual({
      request: { headers: 'not-an-object' },
    })
  })

  it('initializes the Astro SDK exactly once across repeated calls', async () => {
    mockEnv.SENTRY_DSN = 'http://key@localhost:8080/1'
    const { initAstroSentry } = await loadSentry()

    initAstroSentry()
    initAstroSentry()

    expect(sentryAstroInit).toHaveBeenCalledTimes(1)
  })
})
