/**
 * @module domains/auth/components/auth-form/constants
 */
import { PASSWORD_MIN_LENGTH } from '@auth/constants'
import type { AuthMode } from './types'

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
  password: 'Enter your password.',
  confirmPassword: 'The passwords do not match.',
} as const

/** Errors that belong to the password field, by API code. */
export const PASSWORD_ERRORS: Record<string, string> = {
  PASSWORD_TOO_WEAK: `Use at least ${PASSWORD_MIN_LENGTH} characters that are hard to guess.`,
  PASSWORD_BREACHED:
    'This password appeared in a data breach of another site. Choose a different one.',
}

/** Name of each zxcvbn score. */
export const STRENGTH_LABELS = [
  'Very weak',
  'Weak',
  'Fair',
  'Strong',
  'Very strong',
] as const

export const NETWORK_ERROR =
  'We could not reach AniDev. Check your connection and try again.'

/** Provider failures by the `error` code the callback puts in the URL. */
export const PROVIDER_ERRORS: Record<string, string> = {
  ACCOUNT_EXISTS_USE_PASSWORD:
    'This email already has an account. Sign in the way you did before.',
  email_not_found:
    'That account did not share an email. Add one to it, or use another way to sign in.',
}
export const PROVIDER_ERROR_FALLBACK =
  'The sign-in was not completed. Try again or use your email.'
