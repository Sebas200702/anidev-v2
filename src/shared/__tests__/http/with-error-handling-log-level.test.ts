/**
 * Log levels of handled errors in {@link withErrorHandling}.
 *
 * @module shared/__tests__/http/with-error-handling-log-level
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({ env: { NODE_ENV: 'test' } }))
const log = vi.hoisted(() => ({
  error: vi.fn(),
  warn: vi.fn(),
  info: vi.fn(),
  debug: vi.fn(),
}))
vi.mock('@utils/logger-util', () => ({ logger: log }))
vi.mock('@shared/errors/capture-error', () => ({ captureError: vi.fn() }))

const { withErrorHandling } = await import('@shared/http/with-error-handling')
const { authRequired } = await import('@shared/errors/auth-errors')
const { InfraError } = await import('@shared/errors/app-error')
const { ErrorCodes } = await import('@shared/errors/codes')

const context = {} as Parameters<ReturnType<typeof withErrorHandling>>[0]
const failWith = (error: unknown) =>
  withErrorHandling(() => {
    throw error
  })(context)

const wrapperCalls = (fn: ReturnType<typeof vi.fn>) =>
  fn.mock.calls.filter(([, message]) => message === 'Error in API route')

beforeEach(() => vi.clearAllMocks())

describe('withErrorHandling — log level of handled errors', () => {
  it('logs an expected 401 at debug, never at error', async () => {
    const res = await failWith(authRequired())

    expect(res.status).toBe(401)
    expect(wrapperCalls(log.debug)).toHaveLength(1)
    expect(wrapperCalls(log.error)).toHaveLength(0)
  })

  it('does not log an AuthError/401 mapping at warn or error anywhere', async () => {
    await failWith(authRequired())

    expect(log.warn).not.toHaveBeenCalled()
    expect(log.error).not.toHaveBeenCalled()
    expect(log.debug).toHaveBeenCalled()
  })

  it('logs 5xx at error', async () => {
    const res = await failWith(new InfraError(ErrorCodes.DB_ERROR, 'db down'))

    expect(res.status).toBe(503)
    expect(wrapperCalls(log.error)).toHaveLength(1)
    expect(wrapperCalls(log.debug)).toHaveLength(0)
  })
})
