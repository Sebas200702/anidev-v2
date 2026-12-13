/**
 * Song like endpoint.
 *
 * @module pages/api/music/[id]/like
 *
 * **Routes:** `PUT /api/music/:id/like` and `DELETE /api/music/:id/like`
 *
 * **Authentication:** Session required. The prefix is public for reads, so the
 * handler itself calls {@link requireAuthSession}; an anonymous caller gets `401`.
 *
 * Both are idempotent and answer the state after the change.
 *
 * @see {@link musicLikeService} — like and unlike
 * @see {@link musicLikeResponseSchema} — response validation schema
 */
import type { APIContext, APIRoute } from 'astro'
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { enforceRateLimit } from '@middleware/rate-limit'
import { LIKE_RATE_LIMIT } from '@music/constants'
import { getMusicSchema, musicLikeResponseSchema } from '@music/schemas'
import { musicLikeService } from '@music/services/music-like'
import { RateLimitedError } from '@shared/errors/rate-limited-error'

type LikeContext = APIContext & { validated: { params: { id: string } } }

const noStore = () => new Headers({ 'Cache-Control': 'private, no-store' })

/** Session user id, after spending one unit of the user's like budget. */
const authorize = async (locals: APIContext['locals']): Promise<string> => {
  const userId = requireAuthSession(locals)
  const limit = await enforceRateLimit(
    [`rl:music-like:user:${userId}`],
    LIKE_RATE_LIMIT
  )
  if (!limit.allowed) throw new RateLimitedError(limit.retryAfter || 1)
  return userId
}

/**
 * Likes a song as the signed-in user.
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 200 | — | Liked (or already liked) |
 * | 400 | `VALIDATION_ERROR` | Malformed id |
 * | 401 | `UNAUTHORIZED` | No session |
 * | 404 | `MUSIC_NOT_FOUND` | No such song |
 * | 429 | `RATE_LIMITED` | More than {@link LIKE_RATE_LIMIT} writes per minute |
 */
export const PUT: APIRoute = withZodValidation(getMusicSchema)(
  withErrorHandling(
    async ({ locals, validated }: LikeContext) => {
      const userId = await authorize(locals)
      const data = await musicLikeService.like(
        userId,
        Number(validated.params.id)
      )
      return { data, status: 200, meta: {}, headers: noStore() }
    },
    { responseSchema: musicLikeResponseSchema }
  )
)

/** Removes the like of the signed-in user; same errors as {@link PUT}. */
export const DELETE: APIRoute = withZodValidation(getMusicSchema)(
  withErrorHandling(
    async ({ locals, validated }: LikeContext) => {
      const userId = await authorize(locals)
      const data = await musicLikeService.unlike(
        userId,
        Number(validated.params.id)
      )
      return { data, status: 200, meta: {}, headers: noStore() }
    },
    { responseSchema: musicLikeResponseSchema }
  )
)
