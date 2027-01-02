/**
 * The queue of the sender, for the TV to go on by itself when nobody answers.
 *
 * @module domains/player/cast/protocol/schema-queue
 */
import { z } from 'zod'

const label = z.string().max(200)
const id = z.string().min(1).max(200)
const count = z.number().int().min(0)
/** https, or a path of the receiver origin. */
const picture = z
  .string()
  .max(1000)
  .regex(/^(https:\/\/|\/(?!\/))/)

const mediaSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('episode'), malId: count, number: count }),
  z.object({
    kind: z.literal('music'),
    musicId: count,
    versionId: count.optional(),
    version: count.optional(),
    resolution: z.string().max(20).optional(),
    isVideo: z.boolean(),
    animeId: count.optional(),
    animeTitle: label.optional(),
    themeLabel: label.optional(),
  }),
])

export const tvQueueItemSchema = z.object({
  uid: id,
  title: label,
  /** Anime title or artist. */
  subtitle: label.optional(),
  artworkUrl: picture.optional(),
  /** Why it waits for OK once the one before it is over. */
  ask: z.enum(['order', 'play']).optional(),
  media: mediaSchema,
})

export const tvQueueSchema = z.object({
  /** What the page plays; absent from `items` when the TV cannot open it. */
  uid: id.optional(),
  /** In play order: the one playing first, then what follows. */
  items: z.array(tvQueueItemSchema).max(50),
  /** After the last one comes the first. */
  isLoop: z.boolean(),
  /** Episodes played in a row, and how many before asking; 0 never asks. */
  chain: count,
  stillAfter: count,
  /** What the viewer watches with, to open the next one alike. */
  choice: z.object({
    kind: z.enum(['sub', 'hardsub', 'dub']).optional(),
    language: z.string().max(20).optional(),
    isSubtitleOff: z.boolean(),
    height: count.optional(),
    audio: z.enum(['sub', 'dub']),
    /** Wanted languages, the most wanted first. */
    tags: z.array(z.string().max(20)).max(12),
  }),
  /** The same, worded for the TV. */
  chips: z.array(label).max(6),
})
