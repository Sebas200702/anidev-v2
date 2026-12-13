/**
 * Featured-anime carousel API endpoint.
 *
 * @module pages/api/anime/carousel
 *
 * **Route:** `GET /api/anime/carousel`
 *
 * **Authentication:** Public — no session required ({@link isPublicRoute} allowlists `/api/anime`).
 *
 * Returns the slides rendered by the home hero: a random sample of popular
 * anime that have both a banner and a clear logo, themed by a genre drawn on
 * each request (sometimes narrowed to a year window). Two calls rarely match.
 *
 * @see {@link getAnimeCarouselSchema} — request validation schema
 * @see {@link animeCarouselResponseSchema} — response validation schema
 * @see {@link animeCarouselService.getCarousel} — slide builder
 */
import { withPublicCache } from '@http/public-cache'
import {
  animeCarouselResponseSchema,
  getAnimeCarouselSchema,
} from '@anime/schemas/anime-carousel-schema'
import { animeCarouselService } from '@anime/services/anime-carousel'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import type { APIRoute } from 'astro'

/**
 * Returns the featured-anime slides.
 *
 * @remarks
 * **Request:** no parameters.
 *
 * **Success response — `200 OK`**
 *
 * ```typescript
 * {
 *   data: Array<{
 *     malId: number
 *     title: string
 *     clearLogo: string
 *     bannerImage: string
 *     description: string
 *     genres: Array<{ malId: number; name: string; url: string }>
 *     score: number
 *     year: number
 *     season: string
 *   }>
 *   status: 200
 *   // Effective draw theme; `{}` when it fell back to plain popularity
 *   meta: { theme: { genre?: string; years?: { from: number; to?: number } } }
 * }
 * ```
 *
 * **Error responses** (JSON envelope: `{ data: null, status, error, meta }`)
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 500 | `DB_ERROR` | Database query failed |
 * | 500 | `CACHE_ERROR` | Cache read/write failure |
 * | 500 | `UNKNOWN_ERROR` | Unhandled throwable |
 * | 500 | `RESPONSE_VALIDATION_ERROR` | Response envelope fails its Zod schema (wrapper-level) |
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/anime/carousel"
 * ```
 */
export const GET: APIRoute = withPublicCache('SHORT')(
  withZodValidation(getAnimeCarouselSchema)(
    withErrorHandling(
      async () => {
        const { theme, items } = await animeCarouselService.getCarousel()

        return {
          data: items,
          status: 200,
          meta: { theme },
        }
      },
      { responseSchema: animeCarouselResponseSchema }
    )
  )
)
