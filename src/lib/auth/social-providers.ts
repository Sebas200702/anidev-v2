/**
 * Sign-in providers and the ones this deployment has credentials for.
 *
 * @module lib/auth/social-providers
 * @remarks
 * A provider needs an app registered with it, whose redirect URI is
 * `${APP_BASE_URL}/api/auth/callback/<id>`.
 */
import { env } from '@config/env'

/** In the order the sign-in pages show them. */
export const SOCIAL_PROVIDERS = [
  { id: 'google', label: 'Google' },
  { id: 'discord', label: 'Discord' },
  { id: 'twitch', label: 'Twitch' },
  { id: 'github', label: 'GitHub' },
] as const

export type SocialProviderId = (typeof SOCIAL_PROVIDERS)[number]['id']

interface ProviderCredentials {
  clientId: string
  clientSecret: string
}

const ENV_PREFIXES = {
  google: 'GOOGLE',
  discord: 'DISCORD',
  twitch: 'TWITCH',
  github: 'GITHUB',
} as const satisfies Record<SocialProviderId, string>

/** Whether a route parameter names a provider. */
export const isSocialProviderId = (
  value: string | undefined
): value is SocialProviderId => SOCIAL_PROVIDERS.some(({ id }) => id === value)

/** Credentials by provider; those without any are left out. */
export const getSocialCredentials = (): Partial<
  Record<SocialProviderId, ProviderCredentials>
> =>
  Object.fromEntries(
    SOCIAL_PROVIDERS.flatMap(({ id }) => {
      const prefix = ENV_PREFIXES[id]
      const clientId = env[`${prefix}_CLIENT_ID`]
      const clientSecret = env[`${prefix}_CLIENT_SECRET`]
      return clientId && clientSecret ? [[id, { clientId, clientSecret }]] : []
    })
  )
