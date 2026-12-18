/**
 * Zod schemas for anime character API payloads.
 *
 * @module domains/anime/schemas/anime-character-schema
 */
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'
import { mediaUrlSchema } from '@media/schemas'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import { personSchema } from '@anime/schemas/anime-staff-schema'

/**
 * Validates a voice actor attached to a character.
 *
 * @remarks
 * - `person` — {@link personSchema}
 * - `language` — dub language label (e.g. Japanese, English)
 */
export const voiceActorSchema = z.object({
  person: personSchema,
  language: z.string(),
})

/**
 * Validates a character entry on an anime detail page.
 *
 * @remarks
 * **Response body** for `/api/anime/:malId/characters`.
 *
 * `about` is optional: the anime cast list omits it (bio lives on the character
 * endpoint); manga cast entries still carry `null`.
 */
export const animeCharacterSchema = z.object({
  malId: z.number(),
  url: z.string().nullable(),
  name: z.string().nullable(),
  role: z.string().nullable(),
  imageUrl: mediaUrlSchema.nullable(),
  about: z.string().nullable().optional(),
  nameKanji: z.string().nullable().optional(),
  voiceActors: z.array(voiceActorSchema).nullable().optional(),
})

/**
 * **Request schema** — route params for character list requests.
 *
 * @remarks
 * - `params.malId` — `z.coerce.number().int().positive()`
 * - `query` — empty object default
 */
export const getAnimeCharacterSchema = z.object({
  params: z.object({
    malId: int32IdSchema,
  }),
  query: z.object({}).optional().default({}),
  body: z.unknown().optional(),
})

/**
 * **Response schema** — API envelope around `AnimeCharacter[]`.
 */
export const animeCharacterResponseSchema = createApiResponseSchema(
  z.array(animeCharacterSchema)
)
