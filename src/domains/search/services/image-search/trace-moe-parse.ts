/**
 * Response schema, hit type and normalizer of the trace.moe client.
 *
 * @module domains/search/services/image-search/trace-moe-parse
 */

import { z } from 'zod'

const traceMoeAnilistObjectSchema = z.object({
  id: z.number(),
  isAdult: z.boolean().optional(),
  title: z
    .object({
      native: z.string().nullable().optional(),
      romaji: z.string().nullable().optional(),
      english: z.string().nullable().optional(),
    })
    .optional(),
})

const traceMoeRawHitSchema = z.object({
  anilist: z.union([z.number(), traceMoeAnilistObjectSchema]),
  filename: z.string().default(''),
  episode: z.union([z.number(), z.string()]).nullable().optional(),
  from: z.number().default(0),
  to: z.number().default(0),
  similarity: z.number().default(0),
  video: z.string().default(''),
  image: z.string().default(''),
})

export const traceMoeResponseSchema = z.object({
  frameCount: z.number().optional(),
  error: z.string().optional(),
  result: z.array(traceMoeRawHitSchema).default([]),
})

/** Normalized trace.moe match hit. */
export type TraceMoeHit = {
  anilistId: number
  episode: number | string | null
  from: number
  to: number
  similarity: number
  filename: string
  videoUrl: string
  imageUrl: string
  isAdult: boolean
}

/** Result returned by {@link searchTraceMoe}. */
export type TraceMoeSearchResult = {
  topHit: TraceMoeHit | null
  confident: boolean
  hits: TraceMoeHit[]
  error?: string
}

export function normalizeHit(
  raw: z.infer<typeof traceMoeRawHitSchema>
): TraceMoeHit {
  const anilistId =
    typeof raw.anilist === 'object' && raw.anilist !== null
      ? raw.anilist.id
      : raw.anilist
  const isAdult =
    typeof raw.anilist === 'object' && raw.anilist !== null
      ? Boolean(raw.anilist.isAdult)
      : false

  return {
    anilistId,
    episode: raw.episode ?? null,
    from: raw.from,
    to: raw.to,
    similarity: raw.similarity,
    filename: raw.filename,
    videoUrl: raw.video,
    imageUrl: raw.image,
    isAdult,
  }
}
