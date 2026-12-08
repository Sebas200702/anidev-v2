/**
 * Tests for the HTTP mapping of auth errors that carry non-auth codes.
 *
 * @module shared/__tests__/errors/auth-error-http-map
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { mapErrorToHttp } = await import('@shared/errors/map-error-to-http')
const { RegistrationFailedError } = await import('@auth/errors')
const { userUnauthorized } = await import(
  '@user/errors/user-unauthorized-error'
)

describe('mapErrorToHttp for AuthError subclasses', () => {
  it('maps RegistrationFailedError to 400 VALIDATION_ERROR', () => {
    const { status, body } = mapErrorToHttp(new RegistrationFailedError())
    expect(status).toBe(400)
    expect(body.code).toBe('VALIDATION_ERROR')
  })

  it('maps UserUnauthorizedError to 403 USER_UNAUTHORIZED', () => {
    const { status, body } = mapErrorToHttp(userUnauthorized('u1'))
    expect(status).toBe(403)
    expect(body.code).toBe('USER_UNAUTHORIZED')
  })
})
