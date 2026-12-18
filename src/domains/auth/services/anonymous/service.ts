/**
 * Anonymous (visitor) sessions through Better Auth's `anonymous` plugin.
 *
 * @module domains/auth/services/anonymous/service
 */
import { auth } from '@lib/auth/server'
import { mapBetterAuthError } from '@auth/utils/map-better-auth-error'
import type { AnonymousSession } from './types'

export const anonymousService = {
  /**
   * Creates an anonymous user and session.
   *
   * @param requestHeaders - Incoming headers, so the plugin sees any cookie
   * @returns The public user and the headers carrying `Set-Cookie`
   * @remarks The session token stays in the cookie; it is not returned.
   */
  async signIn(requestHeaders: Headers): Promise<AnonymousSession> {
    try {
      const result = await auth.api.signInAnonymous({
        headers: requestHeaders,
        returnHeaders: true,
      })
      const created = result.response?.user
      if (!created) throw new Error('Anonymous sign-in returned no user')
      return {
        user: { id: created.id, isAnonymous: true },
        headers: result.headers,
      }
    } catch (error) {
      throw mapBetterAuthError(error)
    }
  },
}
