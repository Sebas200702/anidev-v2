/**
 * Zod schema of an alternative quality offered by another source (case D).
 *
 * @module domains/streaming/schemas/alternative-quality
 * @remarks Only the id and the height: a server name never reaches the user.
 */
import { z } from 'zod'

/** Validates one alternative quality: another source and its height. */
export const alternativeQualitySchema = z.object({
  id: z.number().int().positive(),
  height: z.number().int().positive(),
})

/** One alternative quality: another source and its height. */
export type AlternativeQuality = z.infer<typeof alternativeQualitySchema>
