/**
 * Zod schema for the `/api/stream/[...path]` catch-all route.
 *
 * @module domains/streaming/schemas/stream-request
 * @remarks
 * Astro delivers the catch-all param as ONE string (`a/b/c`), mirroring the
 * media proxy schema. The segment-level shape (manifest vs rewritten
 * sub-request, hmac/blob formats) is validated by the streaming service's
 * `parseStreamPath` right after — same boundary pattern as
 * `mediaService.parsePath`.
 */
import { z } from 'zod'

/**
 * Validates the streaming proxy request envelope.
 *
 * @remarks The signed path is the whole authorization. `query` only narrows a
 * master playlist (the quality and audio a cast asks for); `body` is unused
 * and declared so the schema documents what the route accepts.
 *
 * @see {@link module:domains/streaming/services/streaming.parseStreamPath} for
 * the segment-level parsing
 */
export const streamRequestSchema = z.object({
  params: z.object({
    path: z.string().min(1),
  }),
  query: z
    .object({
      height: z.coerce.number().int().min(144).max(4320).optional(),
      audio: z
        .string()
        .regex(/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i)
        .max(20)
        .optional(),
    })
    .optional()
    .default({}),
  body: z.unknown().optional(),
})
