/**
 * Zod schemas for the image search cascade endpoint (`POST /api/search/image`).
 *
 * @module domains/search/schemas/image-search-schema
 */
import { z } from 'zod'
import { animeSearchCardSchema } from './catalog-search-card-schema'
import { imageSearchFranchiseSchema } from './image-search-franchise-schema'
import {
  imageSearchAnimeTraceDetectionSchema,
  imageSearchCandidateGroupSchema,
  imageSearchHashMatchSchema,
  imageSearchMatchTypeSchema,
  imageSearchSceneMetaSchema,
  imageSearchTraceMoeMetaSchema,
} from './image-search-meta-schema'

export * from './image-search-meta-schema'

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

export type {
  ImageSearchFranchise,
  ImageSearchWatchEntry,
} from './image-search-franchise-schema'

/** Image search cascade result payload. */
export type ImageSearchResult = z.infer<typeof imageSearchResultSchema>

/** Image search HTTP 200 response envelope. */
export type ImageSearchResponse = z.infer<typeof imageSearchResponseSchema>
