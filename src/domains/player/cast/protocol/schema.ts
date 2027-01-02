/**
 * Shapes of what the sender says; the receiver treats them as untrusted input.
 * Only the receiver page may import this: the player of every page would carry
 * zod otherwise.
 *
 * @module domains/player/cast/protocol/schema
 */
import { z } from 'zod'

import {
  SUBTITLE_COLORS,
  SUBTITLE_EDGE_COLORS,
  SUBTITLE_EDGES,
  SUBTITLE_FONTS,
  SUBTITLE_OUTLINES,
} from '@player/utils/subtitle-style/constants'
import { PROTOCOL_VERSION } from './constants'
import {
  nextDetailSchema,
  tvChapterSchema,
  tvTrackSchema,
} from './schema-media'
import { tvQueueSchema } from './schema-queue'

const version = z.literal(PROTOCOL_VERSION)
const label = z.string().max(200)
/** Only pictures the TV may load: https, or a path of the receiver origin. */
const picture = z
  .string()
  .max(2000)
  .regex(/^(https:\/\/|\/(?!\/))/)
const seconds = z.number().finite().min(0)

export const tvUiSchema = z.object({
  /** Base accent; the receiver derives the lighter and darker steps. */
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  episodeTitle: z.boolean(),
  progressBar: z.boolean(),
  clock: z.boolean(),
  upNext: z.boolean(),
  skipTicket: z.boolean(),
  /** Synced lyrics over a song. */
  lyrics: z.boolean().default(false),
  /** Two manga pages side by side. */
  twoPages: z.boolean().default(false),
  /** Picture of the episode next to its title when the bar is raised. */
  thumbnails: z.boolean().default(true),
  /** Name of the TV and of the viewer, when the sender knows them. */
  device: z.string().max(80).optional(),
  viewer: z.string().max(40).optional(),
  /** What the viewer casts from. */
  sender: z.enum(['phone', 'computer']).optional(),
})

export const subtitleStyleSchema = z.object({
  font: z.enum(SUBTITLE_FONTS),
  size: z.number().min(50).max(200),
  color: z.enum(SUBTITLE_COLORS),
  backgroundOpacity: z.number().min(0).max(1),
  outline: z.enum(SUBTITLE_OUTLINES),
  edge: z.enum(SUBTITLE_EDGES),
  edgeColor: z.enum(SUBTITLE_EDGE_COLORS),
  position: z.number().min(0).max(100),
})

export const tvEpisodeSchema = z.object({
  seriesTitle: label,
  episodeNumber: z.number().int().min(0).optional(),
  episodeTitle: label.optional(),
  score: z.number().min(0).max(10).optional(),
  year: z.number().int().optional(),
  durationMinutes: z.number().int().min(0).optional(),
  genres: z.array(label).max(6).default([]),
  artworkUrl: picture.optional(),
  /** Still of this episode. */
  thumbnailUrl: picture.optional(),
  posterUrl: z
    .string()
    .max(2000)
    .regex(/^(https:\/\/|\/)/)
    .optional(),
  logoUrl: z
    .string()
    .max(2000)
    .regex(/^(https:\/\/|\/)/)
    .optional(),
  storyboardUrl: z
    .string()
    .max(4000)
    .regex(/^(https:\/\/|\/)/)
    .optional(),
  synopsis: z.string().max(600).optional(),
  /** Audio, subtitles, quality and skip, already worded by the sender. */
  chips: z.array(label).max(6).default([]),
  skips: z
    .array(z.object({ label, start: seconds, end: seconds }))
    .max(8)
    .default([]),
  next: z
    .object({
      detail: nextDetailSchema.optional(),
      number: z.number().int().min(0).optional(),
      title: label,
      artworkUrl: picture.optional(),
      /** Why it waits for OK instead of playing by itself. */
      ask: z.enum(['order', 'play', 'still']).optional(),
      /** Seconds the viewer wants after the end before it starts. */
      wait: z.number().min(0).max(15).optional(),
    })
    .optional(),
})

export const senderMessageSchema = z.discriminatedUnion('type', [
  /** A change of the sender, already worded for the TV. */
  z.object({ v: version, type: z.literal('notice'), title: label }),
  z.object({ v: version, type: z.literal('ui'), ui: tvUiSchema }),
  z.object({
    v: version,
    type: z.literal('switching'),
    isOn: z.boolean(),
    /** A song changing between its video and its audio. */
    to: z.enum(['audio', 'video']).optional(),
  }),
  z.object({ v: version, type: z.literal('track'), track: tvTrackSchema }),
  z.object({
    v: version,
    type: z.literal('chapter'),
    chapter: tvChapterSchema,
  }),
  z.object({
    v: version,
    type: z.literal('subtitle-style'),
    style: subtitleStyleSchema,
  }),
  z.object({
    v: version,
    type: z.literal('episode'),
    episode: tvEpisodeSchema,
  }),
  z.object({ v: version, type: z.literal('queue'), queue: tvQueueSchema }),
])
