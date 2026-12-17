/**
 * Sign-in methods available on this deployment.
 *
 * @module domains/auth/config
 */
import {
  getSocialCredentials,
  SOCIAL_PROVIDERS,
  type SocialProviderId,
} from '@lib/auth/social-providers'

/** Whether a provider has its credentials set. */
export const isProviderEnabled = (id: SocialProviderId): boolean =>
  getSocialCredentials()[id] !== undefined

/** Providers to offer, in display order. */
export const getEnabledProviders = () =>
  SOCIAL_PROVIDERS.filter(({ id }) => isProviderEnabled(id))
