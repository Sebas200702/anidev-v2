/**
 * Provider OAuth callback endpoint.
 *
 * @module pages/api/auth/callback/[provider]
 *
 * **Route:** `GET /api/auth/callback/:provider` — public (the provider redirects here).
 *
 * Delegates to Better Auth, which sets the session cookie and redirects to
 * the `callbackURL`. A same-email password account is never opened: the
 * redirect carries `error=ACCOUNT_EXISTS_USE_PASSWORD` instead.
 *
 * @see {@link socialSignInService.callback}
 */
import type { APIRoute } from 'astro'
import { socialSignInService } from '@auth/services/social-sign-in'
import { withOAuthErrors } from '@auth/utils/oauth-redirect'

/** Completes a provider sign-in. */
export const GET: APIRoute = ({ params, request }) =>
  withOAuthErrors(() => socialSignInService.callback(params.provider, request))
