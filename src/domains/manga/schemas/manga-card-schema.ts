/**
 * Zod schema of the compact printed-media card.
 *
 * @module domains/manga/schemas/manga-card-schema
 */
import { z } from 'zod'
import { mediaUrlSchema } from '@media/schemas'

/**
 * Validates a compact printed-media card shown in list and grid views.
 *
 * @remarks
 * | Field | Rule |
 * |-------|------|
 * | `malId` | `z.number()` |
 * | `title` | `z.string()` |
 * | `type` | `z.string()` — `manga`, `novel`, `one_shot`, … |
 * | `year` | `z.number()` |
 * | `status` | `z.string()` |
 * | `score` | `z.number().nullable()` |
 * | `chapters` | `z.number().nullable()` |
 * | `imageUrl` / `smallImageUrl` | `mediaUrlSchema` |
 */
export const mangaCardSchema = z.object({
  malId: z.number(),
  title: z.string(),
  titleEnglish: z.string().nullable().optional(),
  titleJapanese: z.string().nullable().optional(),
  type: z.string(),
  year: z.number(),
  status: z.string(),
  score: z.number().nullable(),
  chapters: z.number().nullable(),
  imageUrl: mediaUrlSchema,
  smallImageUrl: mediaUrlSchema,
  altImageText: z.string(),
})
