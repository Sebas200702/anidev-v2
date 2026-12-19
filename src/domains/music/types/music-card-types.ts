/**
 * Domain types for music card payloads.
 *
 * @module domains/music/types/music-card
 */
import type { z } from 'zod'
import type {
  musicCardAnimeSchema,
  musicCardSchema,
  musicCardStreamSchema,
} from '@music/schemas/music-card-schema'

/**
 * Compact music summary used in list views.
 *
 * @remarks
 * Inferred from {@link musicCardSchema}. Produced by {@link mapMusicCard}.
 *
 * @see {@link MusicListResponse}
 */
export type MusicCard = z.infer<typeof musicCardSchema>

/** One store link of a {@link MusicCard} (inferred from {@link musicCardStreamSchema}). */
export type MusicCardStream = z.infer<typeof musicCardStreamSchema>

/** Anime context of a {@link MusicCard} (inferred from {@link musicCardAnimeSchema}). */
export type MusicCardAnime = z.infer<typeof musicCardAnimeSchema>
