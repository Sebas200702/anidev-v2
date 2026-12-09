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
 * @remarks `query` and `body` are intentionally unused: playback is a GET
 * contract where the signed path is the whole request. They are declared so
 * the schema documents what the route accepts.
 *
 * @see {@link module:domains/streaming/services/streaming.parseStreamPath} for
 * the segment-level parsing
 */
export const streamRequestSchema = z.object({
  params: z.object({
    path: z.string().min(1),
  }),
  query: z.object({}).optional().default({}),
  body: z.unknown().optional(),
})
