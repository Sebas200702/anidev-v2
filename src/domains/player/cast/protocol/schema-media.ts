/**
 * What the sender says about a song or a manga chapter.
 *
 * @module domains/player/cast/protocol/schema-media
 */
import { z } from 'zod'

const label = z.string().max(200)
/** https, or a path of the receiver origin; page URLs are signed and long. */
const picture = z
  .string()
  .max(4000)
  .regex(/^(https:\/\/|\/(?!\/))/)
const count = z.number().int().min(0)

export const tvTrackSchema = z.object({
  title: label,
  artist: label.optional(),
  /** Theme and anime it belongs to. */
  label: label.optional(),
  coverUrl: picture.optional(),
  backdropUrl: picture.optional(),
  musicId: count.optional(),
  versionId: count.optional(),
  isVideo: z.boolean(),
  next: z
    .object({
      title: label,
      artist: label.optional(),
      artworkUrl: picture.optional(),
      isOrder: z.boolean().optional(),
    })
    .optional(),
})

export const tvChapterSchema = z.object({
  title: label,
  coverUrl: picture.optional(),
  number: z.number().min(0).optional(),
  volume: z.number().min(0).optional(),
  language: label.optional(),
  isRtl: z.boolean(),
  /** 1-based; 0 while the chapter opens. */
  page: count,
  total: count,
  pageUrl: picture.optional(),
  /** The page after, for the two-page view. */
  spreadUrl: picture.optional(),
  nextNumber: z.number().min(0).optional(),
  /** What the queue plays next; it goes before the next chapter. */
  nextTitle: label.optional(),
  /** Why the wanted language was not used. */
  note: label.optional(),
  /** Set when there is nothing to read. */
  problem: label.optional(),
  languages: z.array(label).max(12).optional(),
})
