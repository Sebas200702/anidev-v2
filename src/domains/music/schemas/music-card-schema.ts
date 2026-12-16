/**
 * Zod schemas for music card API payloads.
 *
 * @module domains/music/schemas/music-card-schema
 * @remarks
 * **Response schema** — validates mapped list/card DTOs from {@link mapMusicCard}.
 */
import { z } from 'zod'

/**
 * Validates an artist entry on a music card payload.
 *
 * @remarks
 * | Field | Rule |
 * |-------|------|
 * | `name` | `z.string()` |
 * | `id` | `z.number()` — internal artist id (the `/artist/:id` key) |
 * | `malId` | `z.number().nullable()` — linked MAL staff id |
 */
export const musicCardArtistSchema = z.object({
  id: z.number(),
  name: z.string(),
  malId: z.number().nullable(),
})

/**
 * Validates one store link of a music card (`music_stream`).
 *
 * @remarks `provider` is `spotify`, `apple` or `amazon` (MAL's licensed
 * stores); kept a plain string so a new store never breaks the payload.
 */
export const musicCardStreamSchema = z.object({
  provider: z.string(),
  url: z.string(),
})

/**
 * Validates the anime a theme belongs to (`anime_music` → `anime`).
 *
 * @remarks `title` is the canonical (romaji) title, as on anime cards.
 */
export const musicCardAnimeSchema = z.object({
  malId: z.number(),
  title: z.string(),
})

/**
 * Validates a compact music card shown in list views.
 *
 * @remarks
 * | Field | Rule |
 * |-------|------|
 * | `id` | `z.number()` — internal music ID |
 * | `title` | `z.string()` |
 * | `type` | `'opening' \| 'ending' \| 'unknown'` |
 * | `typeCode` | `'OP' \| 'ED' \| 'UNK'` |
 * | `artists` | array of {@link musicCardArtistSchema} |
 * | `coverUrl` | `z.string()` — `/media/music/{id}/cover?w=160` song art |
 * | `audioUrl` | `z.string()` — `/media/music/{id}/audio`, the track's own audio (the 30 s preview plays a window of it) |
 * | `duration` | `z.number()` seconds, `null` when unknown; optional — start offset of the preview |
 * | `streams` | array of {@link musicCardStreamSchema}, Spotify first |
 * | `anime` | {@link musicCardAnimeSchema} or `null` when unlinked |
 *
 * @see {@link mapMusicCard}
 */
export const musicCardSchema = z.object({
  id: z.number(),
  title: z.string(),
  type: z.enum(['opening', 'ending', 'unknown']),
  typeCode: z.enum(['OP', 'ED', 'UNK']),
  artists: z.array(musicCardArtistSchema),
  coverUrl: z.string(),
  audioUrl: z.string(),
  duration: z.number().nullable().optional(),
  streams: z.array(musicCardStreamSchema),
  anime: musicCardAnimeSchema.nullable(),
  /** Whether the song has a theme version, so its audio can play. */
  isPlayable: z.boolean(),
})
