/**
 * @module domains/auth/components/auth-providers/types
 */

/** A sign-in provider the deployment has configured. */
export interface AuthProviderLink {
  id: 'google'
  label: string
  /** Route that starts the provider's consent screen. */
  href: string
}
