/**
 * Zod schemas of the evidence blocks of an image search result (detections,
 * trace.moe, scene index and hash-layer matches, franchise candidate groups).
 *
 * @module domains/search/schemas/image-search-meta-schema
 */
import { z } from 'zod'
import { animeSearchCardSchema } from './catalog-search-card-schema'

/** Single AnimeTrace character/work detection box. */
export const imageSearchAnimeTraceDetectionSchema = z.object({
  box: z.array(z.number()),
  notConfident: z.boolean(),
  characters: z.array(
    z.object({
      work: z.string(),
      character: z.string(),
    })
  ),
})

/** Metadata from a trace.moe frame match. */
export const imageSearchTraceMoeMetaSchema = z.object({
  anilistId: z.number(),
  episode: z.number().nullable(),
  from: z.number(),
  to: z.number(),
  similarity: z.number(),
  filename: z.string(),
  videoUrl: z.string().nullable(),
  imageUrl: z.string().nullable(),
})

/**
 * Scene-index match (S21): the episode and time of the indexed frame that
 * answered. `from` / `to` / `at` are seconds into the episode, like trace.moe.
 * An opening / ending answer (S22) carries `segment` (`op` | `ed`) instead of
 * an episode and time: the theme airs in many episodes.
 */
export const imageSearchSceneMetaSchema = z.object({
  malId: z.number(),
  episode: z.number().optional(),
  from: z.number().optional(),
  to: z.number().optional(),
  at: z.number().optional(),
  segment: z.enum(['op', 'ed']).optional(),
  /** `1 - distance / 128` of the best frame, 0-1. */
  similarity: z.number(),
})

/** Kind of hash-layer match: binary identity or probable perceptual match. */
export const imageSearchMatchTypeSchema = z.enum([
  'exact_match',
  'perceptual_match',
])

/** Hash-layer evidence; distances are present for perceptual matches only. */
export const imageSearchHashMatchSchema = z.object({
  mediaType: z.string(),
  phashDistance: z.number().optional(),
  dhashDistance: z.number().optional(),
  /** Whether the matching row is a catalog image or a learned entry (S14). */
  origin: z.enum(['catalog', 'learned']).optional(),
  /** Source of a learned entry (S14). */
  learnedSource: z
    .enum(['llm', 'trace_moe', 'user_confirmed', 'user_corrected'])
    .optional(),
})

/** Anime that share one franchise among the candidates of a multi-anime hash match (S19). */
export const imageSearchCandidateGroupSchema = z.object({
  /** Title of the most popular anime of the group. */
  franchise: z.string(),
  results: z.array(animeSearchCardSchema),
})

/** AnimeTrace detection entry. */
export type ImageSearchAnimeTraceDetection = z.infer<
  typeof imageSearchAnimeTraceDetectionSchema
>

/** trace.moe match metadata. */
export type ImageSearchTraceMoeMeta = z.infer<
  typeof imageSearchTraceMoeMetaSchema
>

/** Scene-index match metadata. */
export type ImageSearchSceneMeta = z.infer<typeof imageSearchSceneMetaSchema>

/** One franchise group of a multi-anime hash match. */
export type ImageSearchCandidateGroup = z.infer<
  typeof imageSearchCandidateGroupSchema
>
