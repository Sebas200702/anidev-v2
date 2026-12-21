/**
 * Playable music sources endpoint.
 *
 * @module pages/api/music/[id]/sources
 *
 * **Route:** `GET /api/music/:id/sources`
 *
 * **Authentication:** Public (`/api/music` is allowlisted).
 *
 * Never wrapped in `withPublicCache`: sources can be resolved lazily on demand
 * and carry signed URLs, so a shared cache must not hold them.
 *
 * Returns the stored playable sources of a track or, when none are stored,
 * resolves them on demand through the scraper. YouTube/Spotify are never
 * returned.
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | `id` is not a positive integer |
 * | 404 | `MUSIC_NOT_FOUND` | The track does not exist |
 *
 * @see {@link musicSourceService.getSources}
 */
import type { APIContext, APIRoute } from 'astro'
import { NO_STORE_CACHE_CONTROL } from '@http/public-cache'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { getMusicSchema } from '@music/schemas/api-schema'
import { musicSourcesResponseSchema } from '@music/schemas/music-sources-schema'
import { musicSourceService } from '@music/services/music-sources'

/** Stamps `no-store` on every response (success and errors). */
const withNoStore =
  (route: APIRoute): APIRoute =>
  async (context) => {
    const response = await route(context)
    const headers = new Headers(response.headers)
    headers.set('Cache-Control', NO_STORE_CACHE_CONTROL)
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  }

export const GET: APIRoute = withNoStore(
  withZodValidation(getMusicSchema)(
    withErrorHandling(
      async ({
        validated,
      }: APIContext & { validated: { params: { id: string } } }) => {
        const sources = await musicSourceService.getSources(
          Number(validated.params.id)
        )
        return { data: { sources }, status: 200, meta: {} }
      },
      { responseSchema: musicSourcesResponseSchema }
    )
  )
)
