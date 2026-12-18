/**
 * `GET /api/user/queue/similar?kind=music|anime|manga&id=N` — what to play
 * when the queue ran out: songs, anime or manga that share a genre with what
 * just played. The answer does not depend on the caller (no session needed);
 * the service keeps it in Dragonfly for a few minutes, and it is not cached at
 * the edge because it follows the catalog and the caller's moment.
 *
 * @module pages/api/user/queue/similar
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { queueSimilarService } from '@user/services/queue-similar'
import { z } from 'zod'

export const similarRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z.object({
    kind: z.enum(['music', 'anime', 'manga']),
    id: z.coerce.number().int().positive(),
  }),
  body: z.unknown().optional(),
})

export const GET: APIRoute = withZodValidation(similarRequestSchema)(
  withErrorHandling(
    async ({
      validated,
    }: APIContext & {
      validated: { query: { kind: 'music' | 'anime' | 'manga'; id: number } }
    }) => {
      const { kind, id } = validated.query
      const items =
        await queueSimilarService[
          kind === 'music'
            ? 'forMusic'
            : kind === 'manga'
              ? 'forManga'
              : 'forAnime'
        ](id)
      return {
        data: { kind, items },
        status: 200,
        meta: { count: items.length },
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
