/**
 * @module domains/auth/services/password-policy/types
 */

/** How hard a password is to guess. */
export interface PasswordStrength {
  /** zxcvbn score: 0 (guessed at once) to 4. */
  score: number
  /** Whether a new account may use it. */
  isStrong: boolean
  /** What makes it weak, when there is something to say. */
  hint?: string
}
