/**
 * One open session of the account.
 *
 * @module pages/api/auth/sessions/[sessionId]
 *
 * **Route:** `DELETE /api/auth/sessions/:sessionId` — authenticated. Only
 * reaches the sessions of the caller; an unknown id answers the same.
 */
import { sessionIdSchema } from '@auth/schemas'
import { accountSecurityService } from '@auth/services/account-security'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import type { APIContext, APIRoute } from 'astro'

export const DELETE: APIRoute = withZodValidation(sessionIdSchema)(
  withErrorHandling(
    async ({
      locals,
      request,
      validated,
    }: APIContext & { validated: { params: { sessionId: string } } }) => {
      requireAuthSession(locals)
      await accountSecurityService.closeSession(
        request.headers,
        validated.params.sessionId
      )
      return { data: { isClosed: true }, status: 200, meta: {} }
    }
  )
)
