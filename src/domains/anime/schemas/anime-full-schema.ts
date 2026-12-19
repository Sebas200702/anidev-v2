/**
 * Zod schemas for full anime detail API payloads.
 *
 * @module domains/anime/schemas/anime-full-schema
 */
import { int32IdSchema } from '@shared/schemas/query-schema'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { z } from 'zod'
import {
  animeExternalIdsSchema,
  animeGenreSchema,
  animeMediaSchema,
  animeMusicSchema,
  animeRelationsSchema,
  animeTitleSchema,
} from './anime-full-parts-schema'

export * from './anime-full-parts-schema'

/**
 * **Response schema** — expanded anime detail from {@link mapAnimeToFullDetails}.
 */
export const animeFullDetailsSchema = z.object({
  malId: z.number(),
  title: z.string(),
  titles: z.array(animeTitleSchema),
  year: z.number(),
  /** `null` when MAL has no score yet (same as the card payloads). */
  score: z.number().nullable(),
  scoredBy: z.number(),
  popularityRank: z.number().nullable(),
  /** Miembros con el anime en su lista. */
  members: z.number(),
  /** Miembros que lo marcaron como favorito (dato de MAL, solo en su web). */
  favorites: z.number(),
  /** Compañías con su rol (estudio, licenciadora, productora). */
  producers: z.array(
    z.object({
      name: z.string(),
      role: z.string(),
      malId: z.number(),
    })
  ),
  /** ISO-8601 start of airing; `null` until the catalog pipeline fills it. */
  airedFrom: z.string().nullable(),
  /** ISO-8601 end of airing; `null` while airing or unknown. */
  airedTo: z.string().nullable(),
  /**
   * YouTube trailer; `null` when the catalog has none. `embedUrl` is the
   * privacy-friendly player URL (`youtube-nocookie`), not the MAL one.
   */
  trailer: z
    .object({ youtubeId: z.string(), embedUrl: z.string() })
    .nullable()
    .default(null),
  /** Episode duration as published by the source (e.g. `24 min per ep`). */
  duration: z.string().nullable(),
  /** Adaptation source (e.g. `Original`, `Manga`). */
  source: z.string().nullable(),
  /** Global score rank (MAL). */
  rank: z.number().nullable(),
  /** `null` when the source has no age rating. */
  rating: z.string().nullable(),
  /** `null` when the source has no season. */
  season: z.string().nullable(),
  background: z.string(),
  status: z.string(),
  genres: z.array(animeGenreSchema),
  themes: z.array(animeGenreSchema),
  demographics: z.array(animeGenreSchema),
  /** `null` when the source has no synopsis (the UI shows its own copy). */
  synopsis: z.string().nullable(),
  /** YouTube id of the official trailer (the media list only carries proxy URLs). */
  trailerYoutubeId: z.string().nullable().optional(),
  media: z.array(animeMediaSchema),
  relations: z.array(
    z.object({
      relation: z.string(),
      entry: z.array(animeRelationsSchema),
    })
  ),
  type: z.string(),
  /** `null` while the episode count is unknown (e.g. airing). */
  episodes: z.number().nullable(),
  music: z.object({
    openings: z.array(animeMusicSchema),
    endings: z.array(animeMusicSchema),
  }),
  externalIds: z.array(animeExternalIdsSchema),
})

/**
 * **Response envelope** for full detail endpoint.
 */
export const animeFullDetailsResponseSchema = createApiResponseSchema(
  animeFullDetailsSchema
)

/**
 * **Request schema** for `GET /api/anime/:malId/full`.
 */
export const getAnimeFullSchema = z.object({
  params: z.object({
    malId: int32IdSchema,
  }),
  query: z.object({}).optional().default({}),
  body: z.unknown().optional(),
})
