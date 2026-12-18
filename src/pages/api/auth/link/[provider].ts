/**
 * Provider account linking endpoint.
 *
 * @module pages/api/auth/link/[provider]
 *
 * **Route:** `POST /api/auth/link/:provider?callbackURL=/path` — authenticated.
 *
 * Links a provider to the signed-in account (the only way to attach one to an
 * existing password account). `401 AUTH_REQUIRED` without a session.
 *
 * `POST` (not `GET`) so Astro's `checkOrigin` blocks cross-site requests that
 * would otherwise start the linking flow from a victim's browser (CSRF).
 *
 * `DELETE /api/auth/link/:provider` unlinks it: `409 LAST_SIGN_IN_METHOD` when it
 * is the only way in, `409 SESSION_NOT_FRESH` after a day signed in.
 *
 * @see {@link socialSignInService.link}
 */
import type { APIContext, APIRoute } from 'astro'
import { accountSecurityService } from '@auth/services/account-security'
import { withErrorHandling } from '@http/with-error-handling'
import { socialSignInService } from '@auth/services/social-sign-in'
import { requireAuthSession } from '@auth/utils'
import { withOAuthErrors } from '@auth/utils/oauth-redirect'

/** Starts the linking flow for the current user. */
export const POST: APIRoute = ({ params, request, locals }) =>
  withOAuthErrors(async () => {
    requireAuthSession(locals)
    return socialSignInService.link(params.provider, request)
  })

/** Removes a provider from the current user, if another way in is left. */
export const DELETE: APIRoute = withErrorHandling(
  async ({ params, request, locals }: APIContext) => {
    requireAuthSession(locals)
    await accountSecurityService.unlink(request.headers, params.provider ?? '')
    return { data: { isUnlinked: true }, status: 200, meta: {} }
  }
)
