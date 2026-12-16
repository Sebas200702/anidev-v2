/**
 * All-catalogs search API endpoint (quick-search All tab).
 *
 * @module pages/api/search/all
 *
 * **Route:** `GET /api/search/all?q=&limit=`
 *
 * **Authentication:** Public — no session required (`/api/search` prefix).
 *
 * Runs the catalog search of every type (anime, manga, music, characters,
 * artists, staff, studios, magazines) plus published playlists server-side and answers with the top
 * `limit` cards of each plus its total — the same card shapes
 * `GET /api/search` returns per type — so the All tab makes one request
 * instead of eight. Results list the closest match first in every catalog.
 *
 * @see {@link catalogSearchAllRequestSchema} — request validation schema
 * @see {@link catalogSearchAllResponseSchema} — response validation schema
 * @see {@link catalogSearchAllService.search} — search service
 */
import { withPublicCache } from '@http/public-cache'
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  type CatalogSearchAllQuery,
  catalogSearchAllRequestSchema,
  catalogSearchAllResponseSchema,
} from '@search/schemas/catalog-search-all-schema'
import { catalogSearchAllService } from '@search/services/catalog-search-all'

/**
 * Returns the top cards of every catalog.
 *
 * @remarks
 * **Request**
 *
 * | Source | Field | Type | Required | Description |
 * |--------|-------|------|----------|-------------|
 * | Query | `q` | `string` | Yes | Search term, 1–100 chars |
 * | Query | `limit` | `number` | No | Cards per catalog, 1–10 (default 2) |
 *
 * **Success response — `200 OK`**
 *
 * ```typescript
 * {
 *   data: Array<{ type, list: Card[], total: number, error: boolean }>
 *   status: 200
 *   meta: { stale: boolean }
 * }
 * ```
 *
 * One group per catalog, in catalog order, then a trailing
 * `{ type: 'playlists', list: Playlist[], total, error }` section of
 * published playlists (never unlisted/private; `total` is capped at the
 * ranking window). A catalog that failed comes back
 * as `{ list: [], total: 0, error: true }` instead of failing the response;
 * `characters` and `staff` are empty (not errors) for a 1-character `q`.
 *
 * **Error responses:** `400 VALIDATION_ERROR` (missing/blank `q`, bad
 * `limit`).
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/search/all?q=madhouse&limit=2"
 * ```
 */
export const GET: APIRoute = withPublicCache('SHORT')(
  withZodValidation(catalogSearchAllRequestSchema)(
    withErrorHandling(
      async ({
        validated,
      }: APIContext & { validated: { query: CatalogSearchAllQuery } }) => {
        const { value, isStale } =
          await catalogSearchAllService.searchWithPlaylists(validated.query)
        return { data: value, status: 200, meta: { stale: isStale } }
      },
      { responseSchema: catalogSearchAllResponseSchema }
    )
  )
)
