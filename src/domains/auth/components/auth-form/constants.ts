/**
 * @module domains/auth/components/auth-form/constants
 */
import type { AuthMode } from './types'

/** Same bounds as the request schemas. */
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

export const AUTH_ENDPOINTS: Record<AuthMode, string> = {
  login: '/api/auth/login',
  register: '/api/auth/register',
}

export const SUBMIT_LABELS: Record<AuthMode, { idle: string; busy: string }> = {
  login: { idle: 'Sign in', busy: 'Signing in' },
  register: { idle: 'Create account', busy: 'Creating account' },
}

export const FIELD_ERRORS = {
  name: 'Enter your name.',
  email: 'Enter a valid email, like you@example.com.',
  password: `Use at least ${PASSWORD_MIN_LENGTH} characters.`,
} as const

export const NETWORK_ERROR =
  'We could not reach AniDev. Check your connection and try again.'

/** Google failures by the `error` code the callback puts in the URL. */
export const PROVIDER_ERRORS: Record<string, string> = {
  ACCOUNT_EXISTS_USE_PASSWORD:
    'This email already has a password. Sign in with it instead.',
}
export const PROVIDER_ERROR_FALLBACK =
  'Google sign-in was not completed. Try again or use your email.'
