/**
 * Music 30 s preview endpoint.
 *
 * @module pages/api/music/[id]/preview
 *
 * **Route:** `GET /api/music/:id/preview`
 *
 * **Authentication:** Public (`/api/music` is allowlisted).
 *
 * Returns try-before-play previews (iTunes/Deezer) resolved on demand and
 * cached briefly in Redis. They are never player sources: see `/sources`.
 *
 * | Status | Code | When |
 * |--------|------|------|
 * | 400 | `VALIDATION_ERROR` | `id` is not a positive integer |
 * | 404 | `MUSIC_NOT_FOUND` | The track does not exist |
 *
 * @see {@link musicPreviewService.getPreviews}
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { getMusicSchema } from '@music/schemas/api-schema'
import { musicPreviewResponseSchema } from '@music/schemas/music-preview-schema'
import { musicPreviewService } from '@music/services/music-preview'

export const GET: APIRoute = withZodValidation(getMusicSchema)(
  withErrorHandling(
    async ({
      validated,
    }: APIContext & { validated: { params: { id: string } } }) => {
      const previews = await musicPreviewService.getPreviews(
        Number(validated.params.id)
      )
      return { data: { previews }, status: 200, meta: {} }
    },
    { responseSchema: musicPreviewResponseSchema }
  )
)
