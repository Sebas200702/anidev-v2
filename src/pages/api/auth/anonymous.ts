/**
 * Anonymous (visitor) session endpoint.
 *
 * @module pages/api/auth/anonymous
 *
 * **Route:** `POST /api/auth/anonymous`
 *
 * **Authentication:** Public. Called by the client before the first
 * server-bound write of a visitor; never on page load.
 *
 * Creates an anonymous user through Better Auth and forwards its `Set-Cookie`.
 * When a session already exists (anonymous or account) it answers that user
 * and creates nothing, so the call is idempotent.
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 200 | | `{ data: { user: { id, isAnonymous } } }` |
 * | 403 | `AUTH_FORBIDDEN` | Crawler user agent, or not a same-origin browser request |
 * | 429 | `RATE_LIMITED` | Per-IP bucket `rl:anon:<ip>` exhausted (middleware) |
 *
 * @see {@link anonymousService.signIn}
 * @see {@link assertBrowserRequest}
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import {
  anonymousService,
  assertBrowserRequest,
} from '@auth/services/anonymous'

const NO_STORE = 'private, no-store'

export const POST: APIRoute = withErrorHandling(
  async ({ request, locals }: APIContext) => {
    assertBrowserRequest(request)

    if (locals.user) {
      return {
        data: {
          user: { id: locals.user.id, isAnonymous: !!locals.user.isAnonymous },
        },
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': NO_STORE }),
      }
    }

    const { user, headers } = await anonymousService.signIn(request.headers)
    headers.set('Cache-Control', NO_STORE)
    return { data: { user }, status: 200, meta: {}, headers }
  }
)
