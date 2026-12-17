/**
 * @module domains/auth/components/auth-form/types
 */

/** Which credential form is shown. */
export type AuthMode = 'login' | 'register'

export type AuthFieldName = 'name' | 'email' | 'password'

/** What the visitor typed. */
export type AuthValues = Record<AuthFieldName, string>

/** Message per invalid field. */
export type AuthFieldErrors = Partial<AuthValues>

/** State of the password meter. */
export interface PasswordStatus {
  /** Lit segments, up to the minimum length. */
  filled: number
  isLongEnough: boolean
  note: string
  count: string
}
