/**
 * Zod building blocks of the full anime detail payload (media, relations,
 * titles, genres, music, external ids). Re-exported from `./anime-full-schema`.
 *
 * @module domains/anime/schemas/anime-full-parts-schema
 */
import { z } from 'zod'

/**
 * Validates a media asset attached to an anime entry.
 *
 * @remarks
 * - `mediaType` — e.g. trailer, poster
 * - `src` — optional URL string
 * - `size` — required string (defaults applied in mapper)
 */
export const animeMediaSchema = z.object({
  mediaType: z.string(),
  src: z.string().optional(),
  size: z.string(),
})

/**
 * Validates a related anime reference within a relation group.
 */
export const animeRelationsSchema = z.object({
  relatedId: z.number(),
  title: z.string(),
  url: z.url(),
})

/**
 * Validates an alternate title variant for an anime.
 */
export const animeTitleSchema = z.object({
  title: z.string(),
  type: z.enum(['main', 'english', 'japanese', 'synonym']),
})

/**
 * Validates a genre, theme, or demographic taxonomy entry (with MAL id).
 */
export const animeGenreSchema = z.object({
  name: z.string(),
  malId: z.number(),
})

/**
 * Validates an opening or ending theme entry.
 */
export const animeMusicSchema = z.object({
  order: z.number(),
  title: z.string(),
  type: z.enum(['opening', 'ending', 'unknown']),
  /** Rango de episodios que cubre el tema (`1-30`), tal como lo publica MAL. */
  episodes: z.string().nullable(),
  url: z.url(),
  /** Credited artists; `imageUrl` is their staff portrait when linked. */
  artists: z.array(
    z.object({ name: z.string(), imageUrl: z.string().nullable() })
  ),
  /** One store link per provider (Spotify, Apple Music, Amazon Music). */
  streams: z.array(z.object({ provider: z.string(), url: z.url() })),
  /** `/media/music/{id}/audio` preview; absent when no audio is stored. */
  audioUrl: z.string().optional(),
  /** `/media/music/{id}/cover` song art (placeholder when none is found). */
  coverUrl: z.string(),
})

/**
 * Validates an external platform identifier for an anime.
 */
export const animeExternalIdsSchema = z.object({
  id: z.union([z.number(), z.string()]),
  source: z.string(),
})
