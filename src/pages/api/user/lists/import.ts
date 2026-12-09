/**
 * Import a public MyAnimeList or AniList anime list.
 *
 * @module pages/api/user/lists/import
 *
 * **Route** (authenticated; writes only to the caller's own list):
 * - `POST /api/user/lists/import` — body `{ provider: 'anilist' | 'mal', username }`.
 *   Synchronous, capped at 5000 entries (the most recently updated). The newest
 *   entry wins against the stored one; re-importing is idempotent and
 *   `is_favorite` is never touched.
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 200 | — | Summary `{ provider, username, fetched, created, updated, skipped, unmatched, truncated }` |
 * | 400 | `VALIDATION_ERROR` | Unknown provider, bad username or extra fields |
 * | 401 | `AUTH_REQUIRED` | No session |
 * | 404 | `PROVIDER_NOT_CONFIGURED` / `IMPORT_USER_NOT_FOUND` | MAL without `MAL_CLIENT_ID` / unknown user or private list |
 * | 429 | `RATE_LIMITED` | More than 5 imports per minute per IP or per user |
 * | 503 | `EXTERNAL_API_ERROR` | Provider down, throttled or timed out (`Retry-After`) |
 *
 * @example
 * ```bash
 * curl -X POST "http://localhost:4321/api/user/lists/import" -b cookies.txt \
 *   -H 'content-type: application/json' \
 *   -d '{"provider":"anilist","username":"someone"}'
 * ```
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { requireAuthSession } from '@auth/utils'
import { enforceRateLimit, IMPORT_RATE_LIMIT } from '@middleware/rate-limit'
import { RateLimitedError } from '@shared/errors/rate-limited-error'
import {
  listImportRequestSchema,
  listImportResponseSchema,
} from '@user/schemas'
import { listImportService } from '@user/services'
import type { ListImportRequest } from '@user/services/list-import'

export const POST: APIRoute = withZodValidation(listImportRequestSchema)(
  withErrorHandling(
    async ({
      locals,
      validated,
    }: APIContext & { validated: { body: ListImportRequest } }) => {
      const userId = requireAuthSession(locals)
      // The middleware bucket is per IP; this one stops a single account
      // from spreading imports across addresses.
      const limit = await enforceRateLimit(
        [`rl:import:user:${userId}`],
        IMPORT_RATE_LIMIT
      )
      if (!limit.allowed) throw new RateLimitedError(limit.retryAfter || 1)
      const summary = await listImportService.importList(userId, validated.body)
      return {
        data: summary,
        status: 200,
        meta: {},
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    },
    { responseSchema: listImportResponseSchema }
  )
)
