/**
 * Quick-search preview API endpoint.
 *
 * @module pages/api/search/preview
 *
 * **Route:** `GET /api/search/preview?type=<catalog>&id=<id>`
 *
 * **Authentication:** Public — no session required (`/api/search` prefix).
 *
 * The quick-search modal renders its side panel from the list row at once,
 * then asks this endpoint for the per-catalog extras the row does not carry:
 * synopsis and genres (anime, manga), adaptation and authors (manga), store
 * links and more songs by the artist (music), voice cast and appearances
 * (characters), top songs (artists), best-known roles (staff), notable works
 * (studios) and status counts and top titles (magazines).
 *
 * @see {@link searchPreviewRequestSchema} — request validation schema
 * @see {@link searchPreviewResponseSchema} — response validation schema
 * @see {@link searchPreviewService.getPreview} — preview service
 */
import { withPublicCache } from '@http/public-cache'
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  type SearchPreviewQuery,
  searchPreviewRequestSchema,
  searchPreviewResponseSchema,
} from '@search/schemas/search-preview-schema'
import { searchPreviewService } from '@search/services/search-preview'

/**
 * Returns the preview extras of one record.
 *
 * @remarks
 * **Request**
 *
 * | Source | Field | Type | Required | Description |
 * |--------|-------|------|----------|-------------|
 * | Query | `type` | `anime \| manga \| music \| characters \| artists \| staff \| studios \| magazines` | Yes | Catalog |
 * | Query | `id` | `number` | Yes | MAL id (`music.id` / `artist.id` for music and artists) |
 *
 * **Success response — `200 OK`:** `{ data: SearchPreview, status: 200, meta: { stale } }`
 * (`data.type` repeats the catalog).
 *
 * **Error responses:** `400 VALIDATION_ERROR` (unknown `type`, bad `id`),
 * `404 *_NOT_FOUND` (missing or adult record), `503` on infrastructure failure.
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/search/preview?type=anime&id=52991"
 * ```
 */
export const GET: APIRoute = withPublicCache('SHORT')(
  withZodValidation(searchPreviewRequestSchema)(
    withErrorHandling(
      async ({
        validated,
      }: APIContext & { validated: { query: SearchPreviewQuery } }) => {
        const { value, isStale } = await searchPreviewService.getPreview(
          validated.query
        )
        return { data: value, status: 200, meta: { stale: isStale } }
      },
      { responseSchema: searchPreviewResponseSchema }
    )
  )
)
