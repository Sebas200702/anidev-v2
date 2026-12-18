/**
 * Other open sessions of the account.
 *
 * @module pages/api/auth/sessions
 *
 * **Route:** `DELETE /api/auth/sessions` — authenticated. Closes every session
 * but the one asking.
 */
import { accountSecurityService } from '@auth/services/account-security'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import type { APIContext, APIRoute } from 'astro'

export const DELETE: APIRoute = withErrorHandling(
  async ({ locals, request }: APIContext) => {
    requireAuthSession(locals)
    await accountSecurityService.closeOtherSessions(request.headers)
    return { data: { isClosed: true }, status: 200, meta: {} }
  }
)
