/**
 * Domain types for anime card payloads.
 *
 * @module domains/anime/types/anime-card
 */
import type { z } from 'zod'
import type { AnimeDB } from './anime-db.d-types'
import type { animeCardSchema } from '@anime/schemas/anime-card-schema'

/**
 * Compact anime summary used in list and grid views.
 *
 * @remarks
 * Inferred from {@link animeCardSchema}. Produced by {@link mapAnimeCard}.
 *
 * @see {@link AnimeListResponse}
 */
export type AnimeCard = z.infer<typeof animeCardSchema>

/**
 * Columns of an `anime` row that {@link mapAnimeCard} reads.
 *
 * @remarks
 * List queries select only these (no `synopsis`/`background` text), so a page
 * of 24 rows moves ~7 KB instead of ~34 KB from the database.
 */
export type AnimeCardRow = Pick<
  AnimeDB,
  | 'malId'
  | 'title'
  | 'score'
  | 'type'
  | 'status'
  | 'year'
  | 'season'
  | 'episodes'
  | 'rank'
> &
  Partial<Pick<AnimeDB, 'titleEnglish' | 'titleJapanese'>>
