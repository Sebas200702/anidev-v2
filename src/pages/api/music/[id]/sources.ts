/**
 * Playable music sources endpoint.
 *
 * @module pages/api/music/[id]/sources
 *
 * **Route:** `GET /api/music/:id/sources`
 *
 * **Authentication:** Public (`/api/music` is allowlisted).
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
import { withPublicCache } from '@http/public-cache'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { getMusicSchema } from '@music/schemas/api-schema'
import { musicSourcesResponseSchema } from '@music/schemas/music-sources-schema'
import { musicSourceService } from '@music/services/music-sources'

export const GET: APIRoute = withPublicCache('LONG')(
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
