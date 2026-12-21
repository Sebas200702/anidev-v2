/**
 * Password of the signed-in account.
 *
 * @module pages/api/auth/password
 *
 * **Route:** `PUT /api/auth/password` — authenticated.
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `PASSWORD_INCORRECT` | The current password is wrong |
 * | 400 | `PASSWORD_TOO_WEAK` / `PASSWORD_BREACHED` | The new one is refused |
 * | 401 | `AUTH_REQUIRED` | No session |
 * | 409 | `SESSION_NOT_FRESH` | Setting the first one with an old session |
 *
 * @see {@link accountSecurityService}
 */
import { changePasswordSchema } from '@auth/schemas'
import { accountSecurityService } from '@auth/services/account-security'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireRealUser } from '@auth/utils'
import { authRequired } from '@shared/errors/auth-errors'
import type { APIContext, APIRoute } from 'astro'
import type { z } from 'zod'

type Validated = z.infer<typeof changePasswordSchema>

export const PUT: APIRoute = withZodValidation(changePasswordSchema)(
  withErrorHandling(
    async ({
      locals: { user, session },
      request,
      validated,
    }: APIContext & { validated: Validated }) => {
      requireRealUser({ user })
      if (!user || !session) throw authRequired({ route: 'password' })
      const headers = await accountSecurityService.changePassword(
        request.headers,
        { user, session },
        validated.body
      )
      return { data: { isChanged: true }, status: 200, meta: {}, headers }
    }
  )
)
