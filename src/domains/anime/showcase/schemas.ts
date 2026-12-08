/**
 * Zod schemas for the anime showcase's JSON controls.
 *
 * @module domains/anime/showcase/schemas
 */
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
