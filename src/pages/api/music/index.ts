/**
 * Paginated music list API endpoint.
 *
 * @module pages/api/music/index
 *
 * **Route:** `GET /api/music`
 *
 * **Authentication:** Public — no session required ({@link isPublicRoute} allowlists `/api/music`).
 *
 * Returns a filtered, paginated list of music cards for browse and search flows.
 *
 * @see {@link musicListRequestSchema} — request validation schema
 * @see {@link musicListResponseSchema} — response validation schema
 * @see {@link musicListService.getMusicList} — list query service
 * @see {@link mapErrorToHttp} — error-to-HTTP mapping
 */

import { withPublicCache } from '@http/public-cache'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import {
  musicListRequestSchema,
  musicListResponseSchema,
} from '@music/schemas/music-list-schema'
import { musicListService } from '@music/services/music-list'
import type { MusicListFiltersParams } from '@music/types'
import type { APIContext, APIRoute } from 'astro'

/**
 * Returns a paginated, filterable music card list.
 *
 * @remarks
 * **Request**
 *
 * | Source | Field | Type | Required | Default | Description |
 * |--------|-------|------|----------|---------|-------------|
 * | Query | `page` | `number` | No | `1` | Page number (integer ≥ 1) |
 * | Query | `limit` | `number` | No | `10` | Page size (integer 1–100) |
 * | Query | `type` | `string` | No | — | Music type: `OP`, `ED`, `UNK`, or labels `opening` / `ending` |
 * | Query | `query` | `string` | No | — | Free-text search on title |
 *
 * **Success response — `200 OK`**
 *
 * ```typescript
 * {
 *   data: Array<{
 *     id: number
 *     title: string
 *     type: 'opening' | 'ending' | 'unknown'
 *     typeCode: 'OP' | 'ED' | 'UNK'
 *     artists: Array<{ name: string; malId: number }>
 *   }>
 *   status: 200
 *   meta: {
 *     page: number
 *     total: number
 *     hasNext: boolean
 *   }
 * }
 * ```
 *
 * **Error responses** (JSON envelope: `{ data: null, status, error, meta }`)
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | Query params fail {@link musicListRequestSchema} validation |
 * | 500 | `DB_ERROR` | Database query failed |
 * | 500 | `CACHE_ERROR` | Cache read/write failure |
 * | 500 | `UNKNOWN_ERROR` | Unhandled throwable |
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/music?page=1&limit=20&type=OP&query=unravel"
 * ```
 *
 * @example
 * ```typescript
 * const res = await fetch('/api/music?page=1&limit=10&type=opening')
 * const { data, meta } = await res.json()
 * // data: MusicCard[], meta: { page, total, hasNext }
 * ```
 */
export const GET: APIRoute = withPublicCache('SHORT')(
  withZodValidation(musicListRequestSchema)(
    withErrorHandling(
      async ({
        validated,
      }: APIContext & { validated: { query: MusicListFiltersParams } }) => {
        const {
          value: { list: musicCards, total },
          isStale,
        } = await musicListService.getMusicList(validated.query)

        return {
          data: musicCards,
          status: 200,
          meta: {
            stale: isStale,
            page: validated.query.page,
            total,
            hasNext: validated.query.page * validated.query.limit < total,
          },
        }
      },
      { responseSchema: musicListResponseSchema }
    )
  )
)
