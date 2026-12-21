/**
 * Zod schemas for anime card API payloads.
 *
 * @module domains/anime/schemas/anime-card-schema
 * @remarks
 * **Response schema** — validates mapped list/card DTOs from {@link mapAnimeCard}.
 */
import { z } from 'zod'
import { mediaUrlSchema } from '@media/schemas'

/**
 * Validates a compact anime card shown in list and grid views.
 *
 * @remarks
 * | Field | Rule |
 * |-------|------|
 * | `malId` | `z.number()` |
 * | `title` | `z.string()` |
 * | `year` | `z.number()` |
 * | `status` | `z.string()` |
 * | `score` | `z.number().nullable()` |
 * | `type` | `z.string()` |
 * | `imageUrl` | `mediaUrlSchema` |
 * | `smallImageUrl` | `mediaUrlSchema` |
 * | `altImageText` | `z.string()` |
 * | `titleEnglish` / `titleJapanese` | nullable, optional — the card swaps its title in the browser |
 * | `season` / `episodes` / `rank` | nullable, optional — card meta line and rank badge (optional so cards cached before they existed still validate) |
 */
export const animeCardSchema = z.object({
  malId: z.number(),
  title: z.string(),
  year: z.number(),
  status: z.string(),
  score: z.number().nullable(),
  type: z.string(),
  imageUrl: mediaUrlSchema,
  smallImageUrl: mediaUrlSchema,
  altImageText: z.string(),
  season: z.string().nullable().optional(),
  episodes: z.number().nullable().optional(),
  rank: z.number().nullable().optional(),
  titleEnglish: z.string().nullable().optional(),
  titleJapanese: z.string().nullable().optional(),
})
