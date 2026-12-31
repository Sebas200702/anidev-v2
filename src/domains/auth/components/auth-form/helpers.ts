/**
 * Pure rules of the credential form: validation, messages, password meter.
 *
 * @module domains/auth/components/auth-form/helpers
 */
import { clientText } from '@shared/i18n/translate/client'
import { PASSWORD_MIN_LENGTH } from '@auth/constants'
import type { PasswordStrength } from '@auth/services/password-policy'
import {
  FIELD_ERRORS,
  PASSWORD_ERRORS,
  PROVIDER_ERROR_FALLBACK,
  PROVIDER_ERRORS,
  STRENGTH_LABELS,
} from './constants'
import type {
  AuthFieldErrors,
  AuthFieldName,
  AuthMode,
  AuthValues,
  PasswordStatus,
} from './types'

const MAX_SCORE = 4 // Highest zxcvbn score.
const EMAIL_PART = /^[^\s@]+$/

/** One `@`, no whitespace, and a dot inside the domain (not at its ends). */
const isEmail = (value: string): boolean => {
  const [local, domain, ...rest] = value.split('@')
  return (
    rest.length === 0 &&
    local !== undefined &&
    domain !== undefined &&
    EMAIL_PART.test(local) &&
    EMAIL_PART.test(domain) &&
    domain.slice(1, -1).includes('.')
  )
}

/** Whether one field can be sent as it is. */
export const isFieldValid = (
  mode: AuthMode,
  name: AuthFieldName,
  values: AuthValues
): boolean => {
  const value = values[name]
  if (name === 'confirmPassword') {
    return value !== '' && value === values.password
  }
  if (name === 'name') return value.trim() !== ''
  if (name === 'email') return isEmail(value.trim())
  // Accounts older than the current rules sign in with what they have.
  return value.length >= (mode === 'register' ? PASSWORD_MIN_LENGTH : 1)
}

const getFieldError = (mode: AuthMode, name: AuthFieldName) =>
  mode === 'register' && name === 'password'
    ? PASSWORD_ERRORS.PASSWORD_TOO_WEAK
    : FIELD_ERRORS[name]

/** Fields of a form, in display order. */
export const getFieldNames = (mode: AuthMode): AuthFieldName[] =>
  mode === 'register'
    ? ['name', 'email', 'password', 'confirmPassword']
    : ['email', 'password']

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
      .filter((name) => !isFieldValid(mode, name, values))
      .map((name) => [name, getFieldError(mode, name)])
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
  if (
    mode === 'login' &&
    (code === 'AUTH_INVALID_TOKEN' || code === 'VALIDATION_ERROR')
  ) {
    return 'Invalid email or password. Try again.'
  }
  if (mode === 'register' && code === 'VALIDATION_ERROR') {
    return 'We could not create the account. If you have used AniDev before, sign in instead.'
  }
  return 'Something went wrong on our side. Try again in a moment.'
}

/** Explains a provider sign-in that came back with `?error=`. */
export const getProviderErrorMessage = (
  code: string | null
): string | undefined =>
  code ? (PROVIDER_ERRORS[code] ?? PROVIDER_ERROR_FALLBACK) : undefined

const pad = (value: number) => String(value).padStart(2, '0')

/**
 * Describes a new password for the meter under its field.
 *
 * @param strength - Rating of the server; unset while it is not known
 * @param tr - Translator of the server render; the browser one by default
 */
export const describePassword = (
  { length }: string,
  strength?: PasswordStrength,
  tr: typeof clientText = clientText
): PasswordStatus => {
  const missing = PASSWORD_MIN_LENGTH - length
  if (missing > 0) {
    return {
      filled: length,
      isStrong: false,
      label: `${pad(length)} / ${PASSWORD_MIN_LENGTH}`,
      note:
        length === 0
          ? tr('{count} characters minimum', { count: PASSWORD_MIN_LENGTH })
          : tr('{count} more to go', { count: missing }),
    }
  }
  if (!strength) {
    const note = tr('Checking how strong it is')
    return { filled: PASSWORD_MIN_LENGTH, isStrong: false, label: '', note }
  }
  const { score, isStrong, hint = 'Easy to guess' } = strength
  return {
    filled: Math.round((Math.max(1, score) / MAX_SCORE) * PASSWORD_MIN_LENGTH),
    isStrong,
    label: tr(STRENGTH_LABELS[score] ?? ''),
    note: tr(isStrong ? 'Hard to guess' : hint),
  }
}
