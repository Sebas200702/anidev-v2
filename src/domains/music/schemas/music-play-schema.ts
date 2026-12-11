/**
 * Zod schema of `POST /api/music/:id/play`.
 *
 * @module domains/music/schemas/music-play-schema
 */
import { z } from 'zod'
import { MUSIC_PLAY_SOURCES } from '@music/play-constants'
import { getMusicSchema } from './api-schema'

/** Params as `getMusicSchema`; the body is optional `{ source }`. */
export const recordMusicPlaySchema = getMusicSchema.extend({
  query: z.object({}).optional().default({}),
  body: z
    .object({ source: z.enum(MUSIC_PLAY_SOURCES).default('full') })
    .strict()
    .nullish(),
})
