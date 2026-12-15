/**
 * Image-search feedback endpoint (S14).
 *
 * @module pages/api/search/image/feedback
 *
 * **Route:** `POST /api/search/image/feedback` with
 * `{ token, verdict: 'confirm' | 'reject' | 'correct', malId? }`.
 *
 * **Authentication:** session required (`401 AUTH_REQUIRED` otherwise). The
 * `token` is the `feedbackToken` of an image-search response (valid 1 h).
 * Limited by the `rl:image-feedback:<ip>` bucket (20/min) and per user by
 * `rl:image-feedback:user:<id>` (30/hour).
 *
 * | Status | When |
 * |--------|------|
 * | 200 | Feedback recorded (`pending: true` for a correction awaiting a 2nd user) |
 * | 400 | Invalid body, `malId` missing for `correct`, nothing to give feedback on |
 * | 401 | No session |
 * | 404 | Token missing or expired (`MEDIA_NOT_FOUND`), corrected anime missing or adult (`ANIME_NOT_FOUND`) |
 * | 429 | Rate limited (middleware or per-user bucket) |
 *
 * @see {@link submitFeedback} — verdict effects
 */
import { requireAuthSession } from '@auth/utils'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  imageSearchFeedbackRequestSchema,
  imageSearchFeedbackResponseSchema,
} from '@search/schemas/image-search-feedback-schema'
import {
  enforceRateLimit,
  IMAGE_FEEDBACK_USER_RATE_LIMIT,
  IMAGE_FEEDBACK_USER_WINDOW_SECONDS,
} from '@middleware/rate-limit'
import { RateLimitedError } from '@shared/errors/rate-limited-error'
import { submitFeedback } from '@search/services/image-search/feedback'
import type { APIContext, APIRoute } from 'astro'

type Validated = {
  body: {
    token: string
    verdict: 'confirm' | 'reject' | 'correct'
    malId?: number
  }
}

/** Records a signed-in user's verdict on an image-search result. */
export const POST: APIRoute = withZodValidation(
  imageSearchFeedbackRequestSchema
)(
  withErrorHandling(
    async ({ locals, validated }: APIContext & { validated: Validated }) => {
      const userId = requireAuthSession(locals)
      // The middleware bucket is per IP; this one stops a single account
      // from spreading votes across addresses.
      const limit = await enforceRateLimit(
        [`rl:image-feedback:user:${userId}`],
        IMAGE_FEEDBACK_USER_RATE_LIMIT,
        IMAGE_FEEDBACK_USER_WINDOW_SECONDS
      )
      if (!limit.allowed) throw new RateLimitedError(limit.retryAfter || 1)
      const data = await submitFeedback({ ...validated.body, userId })
      return { data, status: 200 }
    },
    { responseSchema: imageSearchFeedbackResponseSchema }
  )
)
