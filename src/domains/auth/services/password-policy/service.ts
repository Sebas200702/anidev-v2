/**
 * Rules of a new password: length, strength and no known breach.
 *
 * @module domains/auth/services/password-policy/service
 */
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MIN_SCORE,
} from '@auth/constants'
import { ValidationError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import { isBreachedPassword } from './breach'
import type { PasswordStrength } from './types'
import { getZxcvbn } from './zxcvbn'

/** Name of the site: a guess anyone would try here. */
const SITE_WORDS = ['anidev', 'anime', 'manga']

/** Words an attacker who knows the account would try first. */
const getPersonalWords = (personal: string[]): string[] =>
  personal.flatMap((value) => [value, ...value.split(/[^\p{L}\p{N}]+/u)])

/**
 * Rates a password.
 *
 * @param personal - Name and email of the account; using them lowers it
 */
export const getPasswordStrength = async (
  password: string,
  personal: string[] = []
): Promise<PasswordStrength> => {
  if (
    password.length < PASSWORD_MIN_LENGTH ||
    password.length > PASSWORD_MAX_LENGTH
  ) {
    return { score: 0, isStrong: false }
  }
  const zxcvbn = await getZxcvbn()
  const words = [...SITE_WORDS, ...getPersonalWords(personal)].filter(Boolean)
  const { score, feedback } = zxcvbn(password, words)
  const isStrong = score >= PASSWORD_MIN_SCORE
  const hint = feedback.warning ?? feedback.suggestions[0]
  return isStrong || !hint ? { score, isStrong } : { score, isStrong, hint }
}

/**
 * Rejects a password a new account may not use.
 *
 * @throws {ValidationError} `PASSWORD_TOO_WEAK` or `PASSWORD_BREACHED`
 */
export const assertPasswordPolicy = async (
  password: string,
  personal: string[]
): Promise<void> => {
  const { isStrong } = await getPasswordStrength(password, personal)
  if (!isStrong) {
    throw new ValidationError(
      ErrorCodes.PASSWORD_TOO_WEAK,
      'Password is too easy to guess'
    )
  }
  if (await isBreachedPassword(password)) {
    throw new ValidationError(
      ErrorCodes.PASSWORD_BREACHED,
      'Password appears in a known data breach'
    )
  }
}
