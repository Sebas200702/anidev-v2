/**
 * Read-side schema for the cached playback entry.
 *
 * @module domains/streaming/cache/episode-playback/schema
 * @remarks
 * Whatever sits in Dragonfly is untrusted input: another deploy, a bad writer
 * or a corrupt value must degrade to a cache miss, never to a thrown
 * `TypeError` deep inside the repository.
 */
import { sourceSkipTimesSchema } from '@streaming/schemas'
import { z } from 'zod'

const cachedThumbnailsSchema = z.object({
  url: z.string().min(1),
  headers: z.record(z.string(), z.string()).optional(),
})

const cachedSourceSchema = z.object({
  ref: z.string().min(1),
  provider: z.string().min(1),
  serverName: z.string().nullable(),
  format: z.string(),
  quality: z.string().nullable(),
  audio: z.string(),
  priority: z.number(),
  src: z.string().min(1),
  headers: z.record(z.string(), z.string()).nullable(),
  audioLanguage: z.string().nullable(),
  hardsubLanguage: z.string().nullable(),
  // A malformed storyboard must not turn a playable entry into a cache miss.
  thumbnails: cachedThumbnailsSchema.optional().catch(undefined),
  skipTimes: sourceSkipTimesSchema,
})

export const cachedEpisodePlaybackSchema = z.object({
  episodeId: z.number().int(),
  malId: z.number().int(),
  episodeNumber: z.number().int(),
  complete: z.boolean(),
  storedAt: z.number(),
  sources: z.array(cachedSourceSchema),
  subtitles: z.array(
    z.object({
      provider: z.string().min(1).optional().catch(undefined),
      language: z.string(),
      src: z.string(),
    })
  ),
})
