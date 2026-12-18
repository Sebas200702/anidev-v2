/**
 * @module domains/auth/services/account-security/types
 */
import type { SocialProviderId } from '@lib/auth/social-providers'

export interface LinkedProvider {
  id: SocialProviderId
  label: string
  isLinked: boolean
}

export interface OpenSession {
  id: string
  name: string
  isPhone: boolean
  isCurrent: boolean
  /** ISO date of the last use. */
  usedAt: string
}

/** Everything the security page shows. */
export interface AccountSecurity {
  hasPassword: boolean
  /** Whether one way to sign in can be removed and leave another. */
  canUnlink: boolean
  providers: LinkedProvider[]
  sessions: OpenSession[]
}
