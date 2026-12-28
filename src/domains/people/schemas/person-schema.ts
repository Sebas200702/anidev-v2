/**
 * Zod schemas for the people API (`/api/people`).
 *
 * @module domains/people/schemas/person-schema
 */
import { pictureCreditSchema } from '@people/schemas/picture-credit-schema'
import { z } from 'zod'
import { CAST_ROLES, PEOPLE_MEDIA } from '@people/constants'
import { mediaUrlSchema } from '@media/schemas'
import { createApiResponseSchema } from '@shared/schemas/api-schema'
import {
  malIdParamsSchema,
  noParams,
  noQuery,
  peoplePagination,
  peopleRequest,
  peopleSearchQuerySchema,
} from './people-common-schema'

const workSchema = z.object({
  malId: z.number(),
  title: z.string(),
  titleEnglish: z.string().nullable().optional(),
  titleJapanese: z.string().nullable().optional(),
  imageUrl: mediaUrlSchema,
})

/** A person in search results. */
export const personCardSchema = z.object({
  malId: z.number(),
  name: z.string(),
  imageUrl: mediaUrlSchema,
  favorites: z.number().nullable(),
})

/** A work the person is credited on, with every position held. */
export const personCreditSchema = workSchema.extend({
  medium: z.enum(PEOPLE_MEDIA),
  year: z.number().nullable(),
  score: z.number().nullable(),
  positions: z.array(z.string()),
})

/** Person profile with the size of each credit list. */
export const personProfileSchema = personCardSchema.extend({
  givenName: z.string().nullable(),
  familyName: z.string().nullable(),
  birthday: z.string().nullable(),
  gender: z.string().nullable(),
  about: z.string().nullable(),
  birthplace: z.string().nullable(),
  bloodType: z.string().nullable(),
  height: z.number().nullable(),
  nameNative: z.string().nullable(),
  deathDate: z.string().nullable(),
  activeFrom: z.number().nullable(),
  activeTo: z.number().nullable(),
  /** Occupations, awards… per fact kind. */
  facts: z.record(z.string(), z.array(z.string())),
  /** Notable works: those the catalog holds, and the names of the rest. */
  notableWorks: z.object({
    cards: z.array(personCreditSchema.extend({ type: z.string().nullable() })),
    others: z.array(z.string()),
  }),
  /** X profile of the portrait shown, when it was taken from there. */
  pictureCredit: pictureCreditSchema.nullable().optional(),
  awards: z.array(
    z.object({
      name: z.string(),
      wins: z.array(
        z.object({
          year: z.number().optional(),
          work: z.string().optional(),
          href: z.string().optional(),
        })
      ),
    })
  ),
  links: z.array(z.object({ label: z.string(), href: z.string() })),
  counts: z.object({
    voices: z.number(),
    animeCredits: z.number(),
    mangaCredits: z.number(),
    music: z.number(),
  }),
})

/** A character the person voices, with up to 3 of its anime. */
export const personVoiceSchema = z.object({
  character: z.object({
    malId: z.number(),
    name: z.string(),
    imageUrl: mediaUrlSchema,
  }),
  language: z.string(),
  anime: z.array(workSchema.extend({ role: z.enum(CAST_ROLES) })),
})

/** **Request** — `GET /api/people`. */
export const personSearchRequestSchema = peopleRequest(
  noParams,
  peopleSearchQuerySchema
)

/** **Request** — `GET /api/people/:malId`. */
export const getPersonSchema = peopleRequest(malIdParamsSchema, noQuery)

/** **Request** — `GET /api/people/:malId/voices`. */
export const personVoicesRequestSchema = peopleRequest(
  malIdParamsSchema,
  z.object({
    ...peoplePagination,
    language: z.string().trim().min(1).max(40).optional(),
  })
)

/** **Request** — `GET /api/people/:malId/credits`. */
export const personCreditsRequestSchema = peopleRequest(
  malIdParamsSchema,
  z.object({
    ...peoplePagination,
    medium: z.enum(PEOPLE_MEDIA).default('anime'),
  })
)

/** **Request** — `GET /api/people/:malId/music`. */
export const personMusicRequestSchema = peopleRequest(
  malIdParamsSchema,
  z.object(peoplePagination)
)

/** **Responses.** */
export const personSearchResponseSchema = createApiResponseSchema(
  z.array(personCardSchema)
)
export const personProfileResponseSchema =
  createApiResponseSchema(personProfileSchema)
export const personVoicesResponseSchema = createApiResponseSchema(
  z.array(personVoiceSchema)
)
export const personCreditsResponseSchema = createApiResponseSchema(
  z.array(personCreditSchema)
)
