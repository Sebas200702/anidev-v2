/**
 * Boundary schema for the sources `POST /v1/resolve` returns.
 *
 * @module domains/streaming/schemas/provider-resolve
 * @remarks
 * The scraper is a separate service, so its payload is validated at the edge.
 * Invalid items are dropped one by one: a single malformed source must not
 * discard the rest of the episode.
 */
import { z } from 'zod'
import { sourceSkipTimesSchema } from './source-skip-times'

const nullableText = z.string().nullable().default(null)

const scrapedThumbnailsSchema = z.object({
  url: z.string().min(1),
  headers: z.record(z.string(), z.string()).optional(),
})

const scrapedSourceSchema = z.object({
  provider: z.string().min(1),
  serverName: nullableText,
  audio: z.enum(['sub', 'dub']),
  format: z.string().min(1),
  quality: nullableText,
  src: z.string().min(1),
  headers: z.record(z.string(), z.string()).nullable().default(null),
  priority: z.number().int(),
  audioLanguage: nullableText,
  hardsubLanguage: nullableText,
  // A malformed storyboard must not drop an otherwise playable source.
  thumbnails: scrapedThumbnailsSchema.optional().catch(undefined),
  skipTimes: sourceSkipTimesSchema,
})

const scrapedSubtitleSchema = z.object({
  /** Source the track belongs to; older scrapers do not send it. */
  provider: z.string().min(1).optional().catch(undefined),
  language: z.string().min(1),
  src: z.string().min(1),
})

/** A source as the scraper resolved it. */
export type ScrapedSource = z.infer<typeof scrapedSourceSchema>

/** A subtitle track as the scraper resolved it. */
export type ScrapedSubtitle = z.infer<typeof scrapedSubtitleSchema>

const keepValid = <T>(schema: z.ZodType<T>, value: unknown): T[] => {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const parsed = schema.safeParse(item)
    return parsed.success ? [parsed.data] : []
  })
}

/** Valid sources of a resolve payload; anything malformed is dropped. */
export const parseScrapedSources = (value: unknown): ScrapedSource[] =>
  keepValid(scrapedSourceSchema, value)

/** Valid subtitle tracks of a resolve payload; anything malformed is dropped. */
export const parseScrapedSubtitles = (value: unknown): ScrapedSubtitle[] =>
  keepValid(scrapedSubtitleSchema, value)
