/**
 * Provider sign-in start endpoint.
 *
 * @module pages/api/auth/sign-in/[provider]
 *
 * **Route:** `GET /api/auth/sign-in/:provider?callbackURL=/path` — public.
 *
 * Answers `302` to the provider's consent screen and sets the OAuth state cookie.
 * `callbackURL` must be a same-site path; anything else becomes `/`.
 * `404 PROVIDER_NOT_CONFIGURED` when it is unknown or has no credentials.
 *
 * @see {@link socialSignInService.start}
 */
import type { APIRoute } from 'astro'
import { socialSignInService } from '@auth/services/social-sign-in'
import { withOAuthErrors } from '@auth/utils/oauth-redirect'

/** Starts a provider sign-in. */
export const GET: APIRoute = ({ params, request }) =>
  withOAuthErrors(() => socialSignInService.start(params.provider, request))
