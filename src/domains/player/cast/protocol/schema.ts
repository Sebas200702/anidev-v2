/**
 * Shapes of every message. Both ends treat the channel as untrusted input.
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
      number: z.number().int().min(0),
      title: label,
      artworkUrl: picture.optional(),
    })
    .optional(),
})

export const senderMessageSchema = z.discriminatedUnion('type', [
  z.object({ v: version, type: z.literal('ui'), ui: tvUiSchema }),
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
])

export const receiverMessageSchema = z.discriminatedUnion('type', [
  z.object({
    v: version,
    type: z.literal('state'),
    state: z.enum([
      'idle',
      'loading',
      'playing',
      'paused',
      'seeking',
      'buffering',
      'error',
    ]),
    position: seconds,
    duration: seconds,
  }),
  /** The TV cannot fetch a signed stream, so the sender loads it. */
  z.object({ v: version, type: z.literal('next') }),
])
