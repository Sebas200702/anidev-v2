/**
 * Zod schemas for full anime detail API payloads.
 *
 * @module domains/anime/schemas/anime-full-schema
 */
import { int32IdSchema } from '@shared/schemas/query-schema'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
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
