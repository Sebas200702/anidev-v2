/**
 * Opening and ending segments a source states about its own file.
 *
 * @module domains/streaming/schemas/source-skip-times
 * @remarks
 * Invalid segments are dropped one by one and bad data reads as absent, so it
 * never costs a playable source. `z.number()` already rejects non-finite
 * values, and the minimum length covers an end at or before the start.
 */
import { z } from 'zod'

const MIN_SECONDS = 20
const MAX_SECONDS = 120

export const sourceSkipTimeSchema = z
  .object({
    kind: z.enum(['Opening', 'Ending']),
    startSeconds: z.number().min(0),
    endSeconds: z.number(),
  })
  .refine(({ startSeconds, endSeconds }) => {
    const length = endSeconds - startSeconds
    return length >= MIN_SECONDS && length <= MAX_SECONDS
  })

/** One segment of the file a source plays, in seconds. */
export type SourceSkipTime = z.infer<typeof sourceSkipTimeSchema>

/** The optional `skipTimes` field as read from an untrusted payload. */
export const sourceSkipTimesSchema = z
  .array(z.unknown())
  .transform((items) => {
    const valid = items.flatMap((item) => {
      const parsed = sourceSkipTimeSchema.safeParse(item)
      return parsed.success ? [parsed.data] : []
    })
    return valid.length > 0 ? valid : undefined
  })
  .optional()
  .catch(undefined)
