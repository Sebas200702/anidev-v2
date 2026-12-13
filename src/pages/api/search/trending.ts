/**
 * Trending searches API endpoint (quick-search empty state).
 *
 * @module pages/api/search/trending
 *
 * **Route:** `GET /api/search/trending?limit=`
 *
 * **Authentication:** Public — no session required (`/api/search` prefix).
 *
 * The most run plain text searches of the last days, from the anonymous
 * search counter. Each entry links to its canonical search page.
 *
 * @see {@link searchTrendingRequestSchema} — request validation schema
 * @see {@link searchTrendingResponseSchema} — response validation schema
 * @see {@link searchTrendingService.list} — trending service
 */
import { withPublicCache } from '@http/public-cache'
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  type SearchTrendingQuery,
  searchTrendingRequestSchema,
  searchTrendingResponseSchema,
} from '@search/schemas/search-trending-schema'
import { searchTrendingService } from '@search/services/search-trending'

/**
 * Returns the trending searches, most run first.
 *
 * @remarks
 * **Request**
 *
 * | Source | Field | Type | Required | Description |
 * |--------|-------|------|----------|-------------|
 * | Query | `limit` | `number` | No | Entries, 1–12 (default 8) |
 *
 * **Success response — `200 OK`**
 *
 * ```typescript
 * {
 *   data: Array<{ type: 'anime' | 'manga' | 'music' | 'characters', query: string, href: string }>
 *   status: 200
 *   meta: { stale: boolean }
 * }
 * ```
 *
 * An empty `data` means nothing trends yet (or the counter is unavailable).
 *
 * **Error responses:** `400 VALIDATION_ERROR` (bad `limit`).
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/search/trending?limit=6"
 * ```
 */
export const GET: APIRoute = withPublicCache('SHORT')(
  withZodValidation(searchTrendingRequestSchema)(
    withErrorHandling(
      async ({
        validated,
      }: APIContext & { validated: { query: SearchTrendingQuery } }) => {
        const { value, isStale } = await searchTrendingService.list(
          validated.query.limit
        )
        return { data: value, status: 200, meta: { stale: isStale } }
      },
      { responseSchema: searchTrendingResponseSchema }
    )
  )
)
