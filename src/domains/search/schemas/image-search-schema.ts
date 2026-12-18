/**
 * Zod schemas for the image search cascade endpoint (`POST /api/search/image`).
 *
 * @module domains/search/schemas/image-search-schema
 */
import { z } from 'zod'
import { animeSearchCardSchema } from './catalog-search-card-schema'
import { imageSearchFranchiseSchema } from './image-search-franchise-schema'

/** Supported image search cascade modes. */
export const imageSearchModeSchema = z.enum([
  'auto',
  'trace_moe',
  'animetrace',
  'vision_llm',
])

/** Winning or attempted layer reported in image search results. */
export const imageSearchLayerSchema = z.enum([
  'hash',
  'scene',
  'trace_moe',
  'animetrace',
  'vision_llm',
  'none',
])

/** JSON request body for `POST /api/search/image`. */
export const imageSearchJsonRequestSchema = z
  .object({
    url: z.url({ protocol: /^https?$/ }).optional(),
    base64: z.string().min(1).optional(),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).optional(),
    mode: imageSearchModeSchema.optional(),
  })
  .refine((data) => Boolean(data.url) || Boolean(data.base64), {
    message: 'Either url or base64 must be provided',
  })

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

/** Result payload for `POST /api/search/image`. */
export const imageSearchResultSchema = z.object({
  layer: imageSearchLayerSchema,
  confident: z.boolean(),
  layersTried: z.array(
    z.enum(['hash', 'scene', 'trace_moe', 'animetrace', 'vision_llm'])
  ),
  results: z.array(animeSearchCardSchema),
  traceMoe: imageSearchTraceMoeMetaSchema.nullable(),
  /** Present only on a scene-index answer (S21). */
  scene: imageSearchSceneMetaSchema.optional(),
  detections: z.array(imageSearchAnimeTraceDetectionSchema),
  llmHint: z
    .object({
      animeTitle: z.string().nullable(),
      nativeTitle: z.string().nullable(),
      characterName: z.string().nullable(),
    })
    .nullable(),
  /** Present only on a hash-layer match (S13). */
  matchType: imageSearchMatchTypeSchema.optional(),
  hashMatch: imageSearchHashMatchSchema.optional(),
  /**
   * Present only when the hash layer matched more than one anime (S19) or the
   * Vision LLM could not name one entry of a franchise (S23): the candidates
   * grouped by franchise, best group first. `results` is the same
   * list flattened and `confident` is `false`.
   */
  candidateGroups: z.array(imageSearchCandidateGroupSchema).optional(),
  /**
   * Franchise-first answer (S25): starting point, the image's entry and the
   * watch order. Absent when the answer is not part of a multi-entry franchise.
   */
  franchise: imageSearchFranchiseSchema.optional(),
  /** Opaque token for `POST /api/search/image/feedback` (bytes inputs, S14). */
  feedbackToken: z.string().optional(),
  /** Page id `<mode>-<sha256 hex>` of `/search/image/<id>` (S26). */
  id: z
    .string()
    .regex(/^[a-z_]+-[0-9a-f]{64}$/)
    .optional(),
})

/** **Response schema** for `POST /api/search/image`. */
export const imageSearchResponseSchema = z.object({
  data: imageSearchResultSchema,
  status: z.literal(200),
})

/** Image search cascade mode. */
export type ImageSearchMode = z.infer<typeof imageSearchModeSchema>

/** Image search result layer. */
export type ImageSearchLayer = z.infer<typeof imageSearchLayerSchema>

/** Validated JSON request body for image search. */
export type ImageSearchJsonRequest = z.infer<
  typeof imageSearchJsonRequestSchema
>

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

export type {
  ImageSearchFranchise,
  ImageSearchWatchEntry,
} from './image-search-franchise-schema'

/** Image search cascade result payload. */
export type ImageSearchResult = z.infer<typeof imageSearchResultSchema>

/** Image search HTTP 200 response envelope. */
export type ImageSearchResponse = z.infer<typeof imageSearchResponseSchema>
