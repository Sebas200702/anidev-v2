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
 * @see {@link socialSignInService.link}
 */
import type { APIRoute } from 'astro'
import { socialSignInService } from '@auth/services/social-sign-in'
import { requireAuthSession } from '@auth/utils'
import { withOAuthErrors } from '@auth/utils/oauth-redirect'

/** Starts the linking flow for the current user. */
export const POST: APIRoute = ({ params, request, locals }) =>
  withOAuthErrors(async () => {
    requireAuthSession(locals)
    return socialSignInService.link(params.provider, request)
  })
