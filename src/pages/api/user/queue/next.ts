/**
 * `GET /api/user/queue/next?kind=anime|manga&id=N` — what to play when the
 * queue ran out and the viewer chose "Next season": the direct sequel of the
 * title that ended (`item` is `null` when there is none). The answer does not
 * depend on the caller (no session needed); the service keeps it in Dragonfly
 * for a few minutes, and it is not cached at the edge.
 *
 * @module pages/api/user/queue/next
 */
import type { APIContext, APIRoute } from 'astro'
import { withErrorHandling } from '@http/with-error-handling'
import { withZodValidation } from '@http/with-validation'
import { queueNextService } from '@user/services/queue-next'
import { z } from 'zod'

export const nextRequestSchema = z.object({
  params: z.object({}).optional().default({}),
  query: z.object({
    kind: z.enum(['anime', 'manga']),
    id: z.coerce.number().int().positive(),
  }),
  body: z.unknown().optional(),
})

export const GET: APIRoute = withZodValidation(nextRequestSchema)(
  withErrorHandling(
    async ({
      validated,
    }: APIContext & {
      validated: { query: { kind: 'anime' | 'manga'; id: number } }
    }) => {
      const { kind, id } = validated.query
      const item =
        kind === 'manga'
          ? await queueNextService.forManga(id)
          : await queueNextService.forAnime(id)
      return {
        data: { kind, item },
        status: 200,
        headers: new Headers({ 'Cache-Control': 'private, no-store' }),
      }
    }
  )
)
