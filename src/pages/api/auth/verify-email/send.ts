/**
 * `POST /api/auth/verify-email/send` — emails a code to the signed-in user.
 *
 * @module pages/api/auth/verify-email/send
 * @remarks
 * Answers the seconds to wait before asking for another one. The address is
 * always the one of the account, never one of the request.
 */
import type { APIRoute } from 'astro'
import { emailVerificationService } from '@auth/services/email-verification'
import { withErrorHandling } from '@http/with-error-handling'
import { requireRealUser } from '@auth/utils'
import { authRequired } from '@shared/errors/auth-errors'

export const POST: APIRoute = withErrorHandling(async ({ locals }) => {
  requireRealUser(locals)
  if (!locals.user) throw authRequired({ route: 'verify-email' })
  const retryAfter = await emailVerificationService.send(locals.user)
  return { data: { retryAfter }, status: 200, meta: {} }
})
