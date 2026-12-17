/**
 * @module domains/auth/components/auth-form/types
 */

/** Which credential form is shown. */
export type AuthMode = 'login' | 'register'

export type AuthFieldName = 'name' | 'email' | 'password' | 'confirmPassword'

/** What the visitor typed. */
export type AuthValues = Record<AuthFieldName, string>

/** Message per invalid field. */
export type AuthFieldErrors = Partial<AuthValues>

/** A rejected request: a message for the form, or for one of its fields. */
export interface AuthFailure {
  message: string
  field?: AuthFieldName
}

/** State of the password meter. */
export interface PasswordStatus {
  /** Lit segments, up to the minimum length. */
  filled: number
  isStrong: boolean
  /** Characters typed, then the name of the strength. */
  label: string
  /** What to improve. */
  note: string
}
