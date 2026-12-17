/**
 * @module domains/auth/components/auth-form/request
 */
import { AUTH_ENDPOINTS, NETWORK_ERROR } from './constants'
import { getAuthErrorMessage } from './helpers'
import type { AuthMode, AuthValues } from './types'

/**
 * Posts the credentials.
 *
 * @returns The message to show, or `undefined` when the session was created
 */
export const sendCredentials = async (
  mode: AuthMode,
  { name, email, password }: AuthValues
): Promise<string | undefined> => {
  const body =
    mode === 'register' ? { name, email, password } : { email, password }
  try {
    const response = await fetch(AUTH_ENDPOINTS[mode], {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (response.ok) return undefined
    const payload = await response.json().catch(() => undefined)
    return getAuthErrorMessage(mode, payload?.code)
  } catch {
    return NETWORK_ERROR
  }
}
