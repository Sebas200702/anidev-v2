/**
 * @module domains/auth/components/auth-form/request
 */
import type { PasswordStrength } from '@auth/services/password-policy'
import { AUTH_ENDPOINTS, NETWORK_ERROR, PASSWORD_ERRORS } from './constants'
import { getAuthErrorMessage } from './helpers'
import type { AuthFailure, AuthMode, AuthValues } from './types'

const STRENGTH_ENDPOINT = '/api/auth/password-strength'
/** The meter gives up instead of checking forever. */
const STRENGTH_TIMEOUT_MS = 5000

const post = (url: string, body: unknown, signal?: AbortSignal) =>
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })

/**
 * Posts the credentials.
 *
 * @returns What went wrong, or `undefined` when the session was created
 */
export const sendCredentials = async (
  mode: AuthMode,
  { name, email, password }: AuthValues
): Promise<AuthFailure | undefined> => {
  const body =
    mode === 'register' ? { name, email, password } : { email, password }
  try {
    const response = await post(AUTH_ENDPOINTS[mode], body)
    if (response.ok) return undefined
    const payload = await response.json().catch(() => undefined)
    const passwordError = PASSWORD_ERRORS[payload?.code]
    return passwordError
      ? { message: passwordError, field: 'password' }
      : { message: getAuthErrorMessage(mode, payload?.code) }
  } catch {
    return { message: NETWORK_ERROR }
  }
}

/**
 * Asks the server how strong a password is.
 *
 * @returns `undefined` when it did not answer or `signal` cancelled it; the
 * rules are applied again when the account is created
 */
export const requestStrength = async (
  { name, email, password }: AuthValues,
  signal: AbortSignal
): Promise<PasswordStrength | undefined> => {
  try {
    const response = await post(
      STRENGTH_ENDPOINT,
      { name, email, password },
      AbortSignal.any([signal, AbortSignal.timeout(STRENGTH_TIMEOUT_MS)])
    )
    return response.ok ? (await response.json()).data : undefined
  } catch {
    return undefined
  }
}
