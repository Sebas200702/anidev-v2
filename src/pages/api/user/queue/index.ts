/**
 * `/api/user/queue` — `GET` reads and `PUT` replaces the player queue of the
 * signed-in account ("Keep it: On all my devices"). The session decides whose
 * queue it is; the body only carries the snapshot, capped in size.
 *
 * @module pages/api/user/queue
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import {
  getUserQueueRequestSchema,
  putUserQueueRequestSchema,
  userQueueResponseSchema,
  userQueueSavedResponseSchema,
} from '@user/schemas'
import { userQueueService } from '@user/services/user-queue'

const privateNoStore = () =>
  new Headers({ 'Cache-Control': 'private, no-store' })

export const GET: APIRoute = withZodValidation(getUserQueueRequestSchema)(
  withErrorHandling(
    async ({ locals }: APIContext) => {
      const userId = requireAuthSession(locals)
      return {
        data: await userQueueService.get(userId),
        status: 200,
        meta: {},
        headers: privateNoStore(),
      }
    },
    { responseSchema: userQueueResponseSchema }
  )
)

export const PUT: APIRoute = withZodValidation(putUserQueueRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { body: { snapshot: unknown } } }) => {
      const userId = requireAuthSession(locals)
      return {
        data: await userQueueService.put(userId, validated.body.snapshot),
        status: 200,
        meta: {},
        headers: privateNoStore(),
      }
    },
    { responseSchema: userQueueSavedResponseSchema }
  )
)
