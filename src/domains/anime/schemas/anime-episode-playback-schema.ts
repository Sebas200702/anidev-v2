/**
 * Zod schemas for the signed playback payload of an anime episode.
 *
 * @module domains/anime/schemas/anime-episode-playback-schema
 * @remarks Re-exported from `./anime-episode-schema`.
 */
import {
  alternativeQualitySchema,
  sourceSkipTimeSchema,
} from '@streaming/schemas'
import { z } from 'zod'

/** `{episodeId}.{provider}.{audio}` — the ref a signed stream URL carries. */
const SOURCE_REF_SEGMENT = String.raw`\d+\.[A-Za-z0-9_-]+\.(?:sub|dub)`

/**
 * Optional trailing segment of the progressive-mp4 "full" variant.
 * Mirrors `FULL_VARIANT_SEGMENT` in
 * `@streaming/services/streaming/constants` (not barrel-exported).
 */
const FULL_VARIANT_SUFFIX = '(?:/full)?'

const signedManifestUrlSchema = z
  .string()
  .regex(
    new RegExp(
      String.raw`^/api/stream/${SOURCE_REF_SEGMENT}/\d+/[0-9a-f]{64}${FULL_VARIANT_SUFFIX}$`
    ),
    'Invalid signed stream URL'
  )

const signedSubtitleUrlSchema = z
  .string()
  .regex(
    new RegExp(
      String.raw`^/api/stream/${SOURCE_REF_SEGMENT}/\d+/[0-9a-f]{64}/vtt/[A-Za-z0-9_-]+$`
    ),
    'Invalid signed subtitle URL'
  )

const signedStoryboardUrlSchema = z
  .string()
  .regex(
    new RegExp(
      String.raw`^/api/stream/${SOURCE_REF_SEGMENT}/\d+/[0-9a-f]{64}/sb/[A-Za-z0-9_-]+$`
    ),
    'Invalid signed storyboard URL'
  )

/**
 * Validates one signed playback source in an episode detail payload.
 */
export const animeEpisodePlaybackSourceSchema = z.object({
  id: z.string().min(1),
  provider: z.string().min(1),
  serverName: z.string().nullable(),
  format: z.string().min(1),
  quality: z.string().nullable(),
  priority: z.number().int(),
  url: signedManifestUrlSchema,
  audioLanguage: z.string().min(1),
  subtitleType: z.enum(['softsub', 'hardsub', 'none']),
  hardsubLanguage: z.string().min(1).nullable(),
  hasSubtitles: z.boolean(),
  alternativeQualities: z.array(alternativeQualitySchema).optional(),
  thumbnailsUrl: signedStoryboardUrlSchema.optional(),
  skipTimes: z.array(sourceSkipTimeSchema).optional(),
})

/**
 * Validates one signed subtitle track in an episode detail payload.
 */
export const animeEpisodeSubtitleSchema = z.object({
  id: z.number().int().positive(),
  /** Source the track belongs to; absent for a track no source owns. */
  provider: z.string().min(1).optional(),
  language: z.string().min(1),
  label: z.string().min(1),
  url: signedSubtitleUrlSchema,
})

/**
 * Validates one selectable language of an episode.
 *
 * @remarks `sources` are the ordered candidate source refs that play
 * this option; fallback never leaves it (nor its kind). `sub` is a separate
 * subtitle track over non-hardsub sources, `hardsub` burned-in subtitles of
 * that language (no track is ever loaded over them), `dub` an audio language.
 */
export const playbackLanguageOptionSchema = z.object({
  kind: z.enum(['sub', 'hardsub', 'dub']),
  language: z.string().min(1),
  label: z.string().min(1),
  sources: z.array(z.string().min(1)),
})

/**
 * Validates the per-request signed playback payload attached to episode detail.
 */
export const animeEpisodePlaybackSchema = z.object({
  sub: z.array(animeEpisodePlaybackSourceSchema),
  dub: z.array(animeEpisodePlaybackSourceSchema),
  subtitles: z.array(animeEpisodeSubtitleSchema),
  languages: z.array(playbackLanguageOptionSchema),
})
