/**
 * Zod schemas of the enriched cards `GET /api/search` returns.
 *
 * @module domains/search/schemas/catalog-search-card-schema
 * @remarks
 * Each schema extends the shared catalog card with search-only fields, so the
 * list pages that reuse those cards are unaffected. Every new field is
 * nullable (or zero / empty) when the catalog does not know it.
 */
import { z } from 'zod'
import { animeCardSchema } from '@anime/schemas/anime-card-schema'
import { mangaCardSchema } from '@manga/schemas/manga-schema'
import { artistCardSchema } from '@music/schemas/artist-card-schema'
import { characterCardSchema } from '@people/schemas/character-schema'
import { personCardSchema } from '@people/schemas/person-schema'
import { producerCardSchema } from '@producer/schemas/producer-schema'
import { SEARCH_CARD_CAST_ROLES, SEARCH_STAFF_KINDS } from '@search/constants'

/** Anime card plus English title, season, episodes, rank and main studio. */
export const animeSearchCardSchema = animeCardSchema.extend({
  titleEnglish: z.string().nullable(),
  titleJapanese: z.string().nullable().optional(),
  season: z.string().nullable(),
  episodes: z.number().nullable(),
  rank: z.number().nullable(),
  studio: z.string().nullable(),
})

/** Printed-media card plus English title, volumes and magazine. */
export const mangaSearchCardSchema = mangaCardSchema.extend({
  titleEnglish: z.string().nullable(),
  titleJapanese: z.string().nullable().optional(),
  volumes: z.number().nullable(),
  serialization: z.string().nullable(),
})

/** A voice actor credited on a character search card. */
export const searchVoiceActorSchema = z.object({
  name: z.string(),
  language: z.string(),
  imageUrl: z.string().optional(),
})

/** Character card plus role, best-known anime and voice actors. */
export const characterSearchCardSchema = characterCardSchema.extend({
  role: z.enum(SEARCH_CARD_CAST_ROLES).nullable(),
  anime: z.object({ malId: z.number(), title: z.string() }).nullable(),
  animeCount: z.number(),
  voiceActors: z.array(searchVoiceActorSchema),
})

/** Staff card plus credit counts, birthday and kind. */
export const staffSearchCardSchema = personCardSchema.extend({
  voiceRoles: z.number(),
  credits: z.number(),
  birthday: z.string().nullable(),
  kind: z.enum(SEARCH_STAFF_KINDS),
})

/**
 * Anime company card: `works` = credited anime, `role` = most frequent anime
 * credit role (`studio`, `producer`, `licensor`).
 */
export const studioSearchCardSchema = producerCardSchema.extend({
  established: z.string().nullable(),
  role: z.string().nullable(),
  /** `/media/studio/:id/logo`, or `null` when the company has no logo. */
  imageUrl: z.string().nullable(),
})

/**
 * Manga magazine card: `name` = matched magazine title, `works` = linked
 * manga, `topManga` = the most popular one. `publisher` is not in the
 * catalog yet and is always `null`.
 */
export const magazineSearchCardSchema = producerCardSchema.extend({
  publisher: z.string().nullable(),
  topManga: z.object({ malId: z.number(), title: z.string() }).nullable(),
  /** `/media/magazine/:id/logo`, or `null` when the magazine has no logo. */
  imageUrl: z.string().nullable(),
})

/** Artist card plus the song attached to its most popular anime. */
export const artistSearchCardSchema = artistCardSchema.extend({
  topSong: z.object({ title: z.string(), animeTitle: z.string() }).nullable(),
})
