/**
 * Profile image gallery API endpoint.
 *
 * @module pages/api/profile-gallery
 *
 * **Route:** `GET /api/profile-gallery`
 *
 * **Authentication:** Public. The gallery (popular anime with their cast and
 * backgrounds) is user-independent and also feeds the guest profile pickers,
 * so `/api/profile-gallery` must be listed in `publicRoutes`.
 *
 * The profile pickers fetch it when they first open instead of having the
 * ~336 options server-rendered into every page.
 *
 * @see {@link profileGalleryService.getGallery}
 */
import { withPublicCache } from '@http/public-cache'
import { withErrorHandling } from '@http/with-error-handling'
import { profileGalleryService } from '@user/services/profile-gallery'
import type { APIRoute } from 'astro'

/**
 * Returns the characters and backgrounds grouped by anime.
 *
 * @remarks
 * **Success response — `200 OK`**
 *
 * ```typescript
 * {
 *   data: Array<{
 *     animeId: number
 *     title: string
 *     characters: Array<{ id: number; name: string; role: string; imageUrl: string }>
 *     banners: Array<{ animeId: number; variant: number; imageUrl: string }>
 *   }>
 *   status: 200
 * }
 * ```
 *
 * **Errors:** `500` envelope (`DB_ERROR` / `CACHE_ERROR` / `UNKNOWN_ERROR`).
 *
 * @example
 * ```bash
 * curl "http://localhost:4321/api/profile-gallery"
 * ```
 */
export const GET: APIRoute = withPublicCache('LONG')(
  withErrorHandling(async () => ({
    data: await profileGalleryService.getGallery(),
    status: 200,
  }))
)
