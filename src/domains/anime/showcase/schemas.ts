/**
 * Zod schemas for the anime showcase's JSON controls.
 *
 * @module domains/anime/showcase/schemas
 */
import {
  animeCharacterSchema,
  animeMediaItemSchema,
  animeStaffSchema,
} from '@anime/schemas'
import { z } from 'zod'
import { isNavigableUrl } from '@utils/navigable-url'

/** Shape the `item.genres` JSON control must satisfy before it is rendered. */
export const genresSchema = z.array(
  z.object({
    malId: z.number().optional(),
    name: z.string(),
    url: z.string().refine(isNavigableUrl),
  })
)

/** `characters` JSON control: a cast list, or `null` for a failed source. */
export const charactersSchema = z.array(animeCharacterSchema).nullable()

/** `staff` JSON control: a staff list, or `null` for a failed source. */
export const staffSchema = z.array(animeStaffSchema).nullable()

/** `media` JSON control: media items, or `null` for a failed source. */
export const mediaSchema = z.array(animeMediaItemSchema).nullable()
