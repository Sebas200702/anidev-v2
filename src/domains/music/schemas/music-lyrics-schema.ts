/**
 * @module @music/schemas/music-lyrics-schema
 * @remarks Request and response schemas of `GET /api/music/:id/lyrics`.
 */
import { z } from 'zod'
import {
  LYRICS_TRANSLATION_TARGETS,
  MUSIC_LYRIC_CUT_KEY_PATTERN,
} from '@music/constants'
import { getMusicSchema } from '@music/schemas/api-schema'
import { createApiResponseSchema } from '@shared/schemas/api-schema'

/** Validates the route param and the optional `cut` query. */
export const getMusicLyricsSchema = getMusicSchema.extend({
  query: z.object({
    cut: z
      .string()
      .regex(MUSIC_LYRIC_CUT_KEY_PATTERN, 'invalid cut key')
      .optional(),
    lang: z.enum(LYRICS_TRANSLATION_TARGETS).optional(),
  }),
})

const lyricLineSchema = z.object({
  timeMs: z.number().optional(),
  text: z.string(),
  romaji: z.string().optional(),
})

const translationSchema = z.object({
  source: z.string(),
  label: z.string(),
  lines: z.array(z.string().nullable()),
})

/** Success envelope of the lyrics route. */
export const musicLyricsResponseSchema = createApiResponseSchema(
  z.object({
    lyrics: z
      .object({
        source: z.string(),
        synced: z.boolean(),
        aligned: z.boolean(),
        confidence: z.number().optional(),
        lines: z.array(lyricLineSchema),
        plain: z.string().optional(),
        language: z.string().optional(),
        romajiStatus: z
          .enum(['ready', 'partial', 'latin', 'unavailable'])
          .optional(),
        translations: z.record(z.string(), translationSchema).optional(),
        onDemand: z
          .array(z.object({ code: z.string(), label: z.string() }))
          .optional(),
      })
      .nullable(),
    cutStatus: z.string().optional(),
  })
)
