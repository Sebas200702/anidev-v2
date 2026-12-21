/**
 * `GET /api/user/continue` — the "continue where you left off" list of the
 * signed-in user: the latest unfinished episode per anime and the manga in
 * progress, newest first, at most 20. Never cached (per user).
 *
 * @module pages/api/user/continue
 *
 * | Status | When |
 * |--------|------|
 * | 200 | `{ data: ContinueItem[] }` |
 * | 401 | No session |
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import { continueResponseSchema, getContinueRequestSchema } from '@user/schemas'
import { continueService } from '@user/services/continue'

export const GET: APIRoute = withZodValidation(getContinueRequestSchema)(
  withErrorHandling(
    async ({ locals }: APIContext) => {
      const userId = requireAuthSession(locals)
      const items = await continueService.list(userId)
      return {
        data: items,
        status: 200,
        meta: { count: items.length },
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: continueResponseSchema }
  )
)
