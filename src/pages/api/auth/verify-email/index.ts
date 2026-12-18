/**
 * `POST /api/auth/verify-email` — confirms the email of the signed-in user
 * with the code they received.
 *
 * @module pages/api/auth/verify-email
 */
import type { APIContext, APIRoute } from 'astro'
import { verifyEmailSchema } from '@auth/schemas'
import { emailVerificationService } from '@auth/services/email-verification'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireRealUser } from '@auth/utils'
import { authRequired } from '@shared/errors/auth-errors'

export const POST: APIRoute = withZodValidation(verifyEmailSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { body: { code: string } } }) => {
      requireRealUser(locals)
      if (!locals.user) throw authRequired({ route: 'verify-email' })
      await emailVerificationService.verify(locals.user, validated.body.code)
      return { data: { isVerified: true }, status: 200, meta: {} }
    }
  )
)
