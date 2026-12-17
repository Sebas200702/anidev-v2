/**
 * @module domains/auth/components/auth-providers/types
 */
import type { SocialProviderId } from '@lib/auth/social-providers'

/** A sign-in provider the deployment has configured. */
export interface AuthProviderLink {
  id: SocialProviderId
  label: string
  /** Route that starts the provider's consent screen. */
  href: string
}
