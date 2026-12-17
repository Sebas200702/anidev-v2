/**
 * Pure rules of the credential form: validation, messages, password meter.
 *
 * @module domains/auth/components/auth-form/helpers
 */
import {
  FIELD_ERRORS,
  PASSWORD_MIN_LENGTH,
  PROVIDER_ERROR_FALLBACK,
  PROVIDER_ERRORS,
} from './constants'
import type {
  AuthFieldErrors,
  AuthFieldName,
  AuthMode,
  AuthValues,
  PasswordStatus,
} from './types'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const IS_VALID: Record<AuthFieldName, (value: string) => boolean> = {
  name: (value) => value.trim() !== '',
  email: (value) => EMAIL_PATTERN.test(value.trim()),
  password: (value) => value.length >= PASSWORD_MIN_LENGTH,
}

/** Whether one field can be sent as it is. */
export const isFieldValid = (name: AuthFieldName, value: string): boolean =>
  IS_VALID[name](value)

/** Fields of a form, in display order. */
export const getFieldNames = (mode: AuthMode): AuthFieldName[] =>
  mode === 'register' ? ['name', 'email', 'password'] : ['email', 'password']

/**
 * Checks what the visitor typed before it is sent.
 *
 * @returns A message per invalid field; empty when the form can be sent
 */
export const validateAuthFields = (
  mode: AuthMode,
  values: AuthValues
): AuthFieldErrors =>
  Object.fromEntries(
    getFieldNames(mode)
      .filter((name) => !isFieldValid(name, values[name]))
      .map((name) => [name, FIELD_ERRORS[name]])
  )

/**
 * Turns an API error code into what the visitor should do next.
 *
 * @remarks
 * A rejected registration never says that the email is taken: that would let
 * anyone test which emails have an account.
 */
export const getAuthErrorMessage = (
  mode: AuthMode,
  code: string | undefined
): string => {
  if (code === 'RATE_LIMITED') {
    return 'Too many attempts. Wait a few minutes and try again.'
  }
  if (mode === 'login' && code === 'AUTH_INVALID_TOKEN') {
    return 'Invalid email or password. Try again.'
  }
  if (mode === 'register' && code === 'VALIDATION_ERROR') {
    return 'We could not create the account. If you have used AniDev before, sign in instead.'
  }
  return 'Something went wrong on our side. Try again in a moment.'
}

/** Explains a Google sign-in that came back with `?error=`. */
export const getProviderErrorMessage = (
  code: string | null
): string | undefined =>
  code ? (PROVIDER_ERRORS[code] ?? PROVIDER_ERROR_FALLBACK) : undefined

const pad = (value: number) => String(value).padStart(2, '0')

const describeLength = (length: number): string => {
  if (length === 0) return `${PASSWORD_MIN_LENGTH} characters minimum`
  const missing = PASSWORD_MIN_LENGTH - length
  return missing > 0 ? `${missing} more to go` : 'Long enough'
}

/** Describes a password for the meter under its field. */
export const describePassword = ({ length }: string): PasswordStatus => ({
  filled: Math.min(length, PASSWORD_MIN_LENGTH),
  isLongEnough: length >= PASSWORD_MIN_LENGTH,
  note: describeLength(length),
  count: `${pad(length)} / ${pad(PASSWORD_MIN_LENGTH)}`,
})
