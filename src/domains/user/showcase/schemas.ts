/**
 * Shapes the user showcase's JSON controls must satisfy.
 *
 * @module domains/user/showcase/schemas
 */
import { z } from 'zod'
import { userListStatusSchema } from '@user/schemas/user-list-schema'

/** The `entry` prop of {@link AddToList}: a list entry, or `null`. */
export const listEntrySchema = z
  .object({
    status: userListStatusSchema,
    isFavorite: z.boolean(),
    score: z.number().min(1).max(10).nullable(),
  })
  .nullable()
