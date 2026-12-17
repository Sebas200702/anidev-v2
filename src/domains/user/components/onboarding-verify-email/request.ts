/**
 * @module domains/user/components/onboarding-verify-email/request
 */
import {
  CODE_ERRORS,
  NETWORK_ERROR,
  SEND_ENDPOINT,
  SEND_ERROR,
  SEND_LIMIT_ERROR,
  VERIFY_ENDPOINT,
} from './constants'

const post = (url: string, body: unknown = {}) =>
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

/**
 * Checks the code.
 *
 * @returns The message to show, or `undefined` when the email is verified
 */
export const sendCode = async (code: string): Promise<string | undefined> => {
  try {
    const response = await post(VERIFY_ENDPOINT, { code })
    if (response.ok) return undefined
    const payload = await response.json().catch(() => undefined)
    return CODE_ERRORS[payload?.code] ?? NETWORK_ERROR
  } catch {
    return NETWORK_ERROR
  }
}

/** Asks for an email; `retryAfter` is the wait before the next one. */
export const requestEmail = async (): Promise<{
  retryAfter: number
  error?: string
}> => {
  try {
    const response = await post(SEND_ENDPOINT)
    if (response.ok) return (await response.json()).data
    if (response.status !== 429) return { retryAfter: 0, error: SEND_ERROR }
    const retryAfter = Number(response.headers.get('Retry-After')) || 60
    return { retryAfter, error: SEND_LIMIT_ERROR }
  } catch {
    return { retryAfter: 0, error: NETWORK_ERROR }
  }
}
