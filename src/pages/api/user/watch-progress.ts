/**
 * Watch-progress API route: read, save and clear episode progress.
 *
 * @module pages/api/user/watch-progress
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import {
  getWatchProgressRequestSchema,
  putWatchProgressRequestSchema,
  watchProgressResponseSchema,
  watchProgressMutationResponseSchema,
} from '@user/schemas'
import type { WatchProgressRequest } from '@user/schemas/watch-progress-schema'
import { watchProgressService } from '@user/services'

export const GET: APIRoute = withZodValidation(getWatchProgressRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & {
      validated: { query: { animeId?: number } }
    }) => {
      const userId = requireAuthSession(locals)
      const entries = await watchProgressService.list(
        userId,
        validated.query?.animeId
      )
      return {
        data: entries,
        status: 200,
        meta: { count: entries.length },
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: watchProgressResponseSchema }
  )
)

/** `PUT` is the canonical verb; `POST` serves `navigator.sendBeacon`. */
export const PUT: APIRoute = withZodValidation(putWatchProgressRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { body: WatchProgressRequest } }) => {
      const userId = requireAuthSession(locals)
      const entry = await watchProgressService.upsert(userId, validated.body)
      return {
        data: entry,
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: watchProgressMutationResponseSchema }
  )
)

export const POST: APIRoute = PUT

/** Clears the progress of the caller. */
export const DELETE: APIRoute = withErrorHandling(
  async ({ locals }: APIContext) => {
    const userId = requireAuthSession(locals)
    const removed = await watchProgressService.clear(userId)
    return {
      data: { removed },
      status: 200,
      meta: {},
      headers: new Headers({ 'Cache-Control': 'private, no-store' }),
    }
  }
)
