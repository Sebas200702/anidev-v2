/**
 * Provider sign-in and linking use cases.
 *
 * @module domains/auth/services/social-sign-in/service
 * @remarks
 * Wraps Better Auth's social endpoints so routes stay thin: provider check,
 * open-redirect guard on `callbackURL`, and JSON-to-redirect conversion.
 */
import { config } from '@/config'
import { isProviderEnabled } from '@auth/config'
import { sanitizeCallbackURL } from '@auth/utils/callback-url'
import {
  mapCallbackRedirect,
  providerNotConfigured,
  toRedirect,
} from '@auth/utils/oauth-redirect'
import { auth } from '@lib/auth/server'
import {
  isSocialProviderId,
  type SocialProviderId,
} from '@lib/auth/social-providers'

/** Absolute same-site destination for Better Auth (`callbackURL` / error URL). */
const destination = (rawCallbackURL: string | null) =>
  `${config.baseUrl}${sanitizeCallbackURL(rawCallbackURL, config.baseUrl)}`

/** Narrows a route parameter to a provider that can be used here. */
const requireProvider = (id: string | undefined): SocialProviderId => {
  if (isSocialProviderId(id) && isProviderEnabled(id)) return id
  throw providerNotConfigured(id ?? '')
}

/** Provider sign-in flow (start, callback, explicit link). */
export const socialSignInService = {
  /**
   * Starts the consent flow.
   *
   * @param id - Provider named by the route
   * @param request - Incoming request; `?callbackURL=` and the optional
   * `?errorCallbackURL=` (where a failed sign-in lands) are read from it
   * @returns `302` to the provider with the OAuth state cookie
   * @throws {DomainError} `PROVIDER_NOT_CONFIGURED`
   */
  async start(id: string | undefined, request: Request): Promise<Response> {
    const provider = requireProvider(id)
    const params = new URL(request.url).searchParams
    const target = destination(params.get('callbackURL'))
    const errorTarget = params.has('errorCallbackURL')
      ? destination(params.get('errorCallbackURL'))
      : target
    const response = await auth.api.signInSocial({
      body: {
        provider,
        callbackURL: target,
        errorCallbackURL: errorTarget,
      },
      headers: request.headers,
      asResponse: true,
    })
    return toRedirect(response, target)
  },

  /**
   * Completes the flow; an unlinked same-email account becomes
   * `error=ACCOUNT_EXISTS_USE_PASSWORD` on the destination.
   *
   * @param id - Provider named by the route
   * @param request - The provider's redirect back to the callback route
   * @returns Better Auth's redirect (session cookie on success)
   * @throws {DomainError} `PROVIDER_NOT_CONFIGURED`
   */
  async callback(id: string | undefined, request: Request): Promise<Response> {
    requireProvider(id)
    return mapCallbackRedirect(await auth.handler(request))
  },

  /**
   * Links the provider to the signed-in account (caller checks the session).
   *
   * @param id - Provider named by the route
   * @param request - Incoming request carrying the session cookie
   * @returns `302` to the provider, or to the destination when already linked
   * @throws {DomainError} `PROVIDER_NOT_CONFIGURED`
   */
  async link(id: string | undefined, request: Request): Promise<Response> {
    const provider = requireProvider(id)
    const target = destination(
      new URL(request.url).searchParams.get('callbackURL')
    )
    const response = await auth.api.linkSocialAccount({
      body: {
        provider,
        callbackURL: target,
        errorCallbackURL: target,
      },
      headers: request.headers,
      asResponse: true,
    })
    return toRedirect(response, target)
  },
}
