/**
 * @module domains/user/components/onboarding-verify-email/constants
 */

export const CODE_LENGTH = 6

export const VERIFY_ENDPOINT = '/api/auth/verify-email'
export const SEND_ENDPOINT = '/api/auth/verify-email/send'

export const INCOMPLETE_ERROR = `Enter the ${CODE_LENGTH} digits of the code.`

/** Errors of the code field, by API code. */
export const CODE_ERRORS: Record<string, string> = {
  VERIFICATION_CODE_INVALID: 'That is not the code. Check it and try again.',
  VERIFICATION_CODE_EXPIRED: 'That code no longer works. Ask for a new one.',
  RATE_LIMITED: 'Too many attempts. Wait a minute and try again.',
}

export const SEND_ERROR =
  'We could not send the email. Try again, or do it later.'
export const SEND_LIMIT_ERROR =
  'You asked for several codes. Wait a while before asking for another.'
export const NETWORK_ERROR =
  'We could not reach AniDev. Check your connection and try again.'
