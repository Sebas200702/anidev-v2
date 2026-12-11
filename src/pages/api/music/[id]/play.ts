/**
 * Play report endpoint.
 *
 * @module pages/api/music/[id]/play
 *
 * **Route:** `POST /api/music/:id/play` with an optional `{ source }` body
 * (`full` default, or `preview`).
 *
 * **Authentication:** public (`/api/music` is allowlisted); the session, when
 * present, attaches the play to the user. Anonymous plays count too.
 *
 * Abuse guards: `rl:play:ip:<ip>` and `rl:play:user:<id>` buckets
 * ({@link PLAY_RATE_LIMIT} per window) and a per-actor, per-track dedupe
 * window ({@link PLAY_DEDUPE_WINDOW_SECONDS}) that answers `204` without
 * recording.
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 204 | - | Play recorded (or deduped) |
 * | 400 | `VALIDATION_ERROR` | Invalid id or body |
 * | 404 | `MUSIC_NOT_FOUND` | The track does not exist |
 * | 429 | `RATE_LIMITED` | A bucket is exhausted |
 */
import type { APIContext, APIRoute } from 'astro'
import { withZodValidation } from '@http/with-validation'
import { enforceRateLimit, getClientIp } from '@middleware/rate-limit'
import { PLAY_RATE_LIMIT, type MusicPlaySource } from '@music/play-constants'
import { recordMusicPlaySchema } from '@music/schemas'
import { musicPlayService } from '@music/services/music-play'
import { RateLimitedError } from '@shared/errors/rate-limited-error'
import { createErrorResponse } from '@shared/http/create-api-response-util'
import { jsonResponse } from '@shared/http/api-response-serialize-util'

type PlayContext = APIContext & {
  validated: {
    params: { id: string }
    body?: { source: MusicPlaySource } | null
  }
}

export const POST: APIRoute = withZodValidation(recordMusicPlaySchema)(
  async ({ validated, request, locals }: PlayContext) => {
    try {
      const ip = getClientIp(request)
      const userId = locals.user?.id ?? null
      const keys = [`rl:play:ip:${ip}`]
      if (userId) keys.push(`rl:play:user:${userId}`)
      const limit = await enforceRateLimit(keys, PLAY_RATE_LIMIT)
      if (!limit.allowed) throw new RateLimitedError(limit.retryAfter || 1)
      await musicPlayService.record({
        musicId: Number(validated.params.id),
        userId,
        ip,
        source: validated.body?.source ?? 'full',
      })
      return new Response(null, { status: 204 })
    } catch (error) {
      const { payload, headers } = createErrorResponse(error)
      return jsonResponse(payload, headers, payload.status)
    }
  }
)
