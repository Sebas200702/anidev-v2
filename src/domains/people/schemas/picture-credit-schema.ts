/**
 * Zod shape of the credit of a portrait.
 *
 * @module domains/people/schemas/picture-credit-schema
 */
import { z } from 'zod'

/** The credit of the portrait shown. */
export const pictureCreditSchema = z.discriminatedUnion('source', [
  z.object({ source: z.literal('x'), href: z.string() }),
  z.object({
    source: z.literal('commons'),
    author: z.string().nullable(),
    license: z.string().nullable(),
    licenseUrl: z.string().nullable(),
    fileUrl: z.string().nullable(),
  }),
])
