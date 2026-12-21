/**
 * Types for the client-side session shell cached across edge-cached HTML pages.
 *
 * @module shared/utils/client-session/types
 */

export type ClientThemeMode = 'dark' | 'light' | 'system' | 'hour'

export interface ClientShellUser {
  readonly id: string
  readonly name: string
  readonly email: string
  readonly avatar: string | null
  readonly canVerifyEmail: boolean
  /** `true` for a guest session created by the server on demand; missing means a real account. */
  readonly isAnonymous?: boolean
}

export interface ClientShellAppearance {
  readonly themeCss: string
  readonly themeMode: ClientThemeMode
}

export interface ClientShellData {
  readonly user: ClientShellUser
  readonly appearance: ClientShellAppearance
}
