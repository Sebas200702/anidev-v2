/**
 * Zod schema of an episode's release, shared by episode and slide payloads.
 *
 * @module domains/anime/schemas/episode-release-schema
 */
import { z } from 'zod'

/** `null` = no restriction; compare `airsAt` with now, never cached flags. */
export const episodeReleaseSchema = z
  .object({
    airsAt: z.string().nullable(),
    isEstimated: z.boolean(),
    isDayKnown: z.boolean(),
    isTimeKnown: z.boolean(),
  })
  .nullable()
