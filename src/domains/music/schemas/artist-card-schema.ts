/**
 * Zod schema for music artist search cards.
 *
 * @module domains/music/schemas/artist-card-schema
 */
import { z } from 'zod'
import { mediaUrlSchema } from '@media/schemas'

/**
 * Validates an artist card shown in search results.
 *
 * @remarks
 * | Field | Rule |
 * |-------|------|
 * | `id` | `z.number()` — internal artist ID |
 * | `name` | `z.string()` |
 * | `malId` | `z.number().nullable()` — linked MAL staff id |
 * | `songs` | `z.number()` — themes credited to the artist |
 * | `anime` | `z.number()` — distinct anime those themes belong to |
 * | `imageUrl` | media URL of the staff portrait, `null` without `malId` |
 *
 * @see {@link mapArtistCard}
 */
export const artistCardSchema = z.object({
  id: z.number(),
  name: z.string(),
  malId: z.number().nullable(),
  songs: z.number(),
  anime: z.number(),
  imageUrl: mediaUrlSchema.nullable(),
})
