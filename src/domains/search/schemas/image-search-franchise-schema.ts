/**
 * Zod schemas of the franchise-first answer (S25) of `POST /api/search/image`.
 *
 * @module domains/search/schemas/image-search-franchise-schema
 */
import { z } from 'zod'
import { animeSearchCardSchema } from './catalog-search-card-schema'

/** One entry of a franchise's watch order, chronological. */
export const imageSearchWatchEntrySchema = z.object({
  malId: z.number(),
  title: z.string(),
  type: z.string().nullable(),
  year: z.number().nullable(),
  season: z.string().nullable(),
  episodes: z.number().nullable(),
  /** The entry the image most likely comes from (best S23/S24 score). */
  probable: z.boolean(),
})

/**
 * The franchise an answer belongs to: its starting point and watch order.
 * Present only when the answer identifies a franchise of several entries but
 * not the exact one, or when an exact answer is a sequel (S25).
 */
export const imageSearchFranchiseSchema = z.object({
  name: z.string(),
  /** Where to start: the earliest TV entry by air date, else the earliest. */
  primary: animeSearchCardSchema,
  /** The entry the image is from; `null` when unknown. */
  imageEntry: z
    .object({ malId: z.number(), confident: z.boolean() })
    .nullable(),
  watchOrder: z.array(imageSearchWatchEntrySchema),
})

/** One entry of a franchise watch order. */
export type ImageSearchWatchEntry = z.infer<typeof imageSearchWatchEntrySchema>

/** Franchise block of an image search result. */
export type ImageSearchFranchise = z.infer<typeof imageSearchFranchiseSchema>
