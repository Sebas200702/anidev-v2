/**
 * Everything the sign-in and registration pages need from their URL.
 *
 * @module domains/auth/services/auth-page/service
 */
import { config } from '@config/index'
import { isGoogleEnabled } from '@auth/config'
import type { AuthProviderLink } from '@auth/components/auth-providers/types'
import { authArtworkService } from '@auth/services/auth-artwork'
import { type AuthPath, buildGoogleHref } from '@auth/utils/auth-href'
import { sanitizeCallbackURL } from '@auth/utils/callback-url'

/**
 * Reads the destination and loads the artwork and the configured providers.
 *
 * @param path - The page being rendered
 * @param url - Request URL (`?callbackURL=`, `?error=`)
 */
export const loadAuthPage = async (path: AuthPath, url: URL) => {
  const callbackURL = sanitizeCallbackURL(
    url.searchParams.get('callbackURL'),
    config.baseUrl
  )
  const providers: AuthProviderLink[] = isGoogleEnabled()
    ? [
        {
          id: 'google',
          label: 'Google',
          href: buildGoogleHref(path, callbackURL),
        },
      ]
    : []
  return {
    callbackURL,
    providers,
    slides: await authArtworkService.getSlides(),
    errorCode: url.searchParams.get('error'),
  }
}
