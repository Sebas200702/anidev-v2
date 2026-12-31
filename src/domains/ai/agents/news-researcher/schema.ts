/**
 * @module domains/ai/agents/news-researcher/schema
 */
import { z } from 'zod'

export const researchInputSchema = z.object({
  title: z.string().max(300),
  facts: z.array(z.string().max(200)).max(30),
  subject: z
    .object({
      type: z.string().max(20),
      id: z.number().int().positive(),
      name: z.string().max(200),
      match: z.enum(['sure', 'possible']),
    })
    .optional(),
  background: z.string().max(600),
})

const ref = z.number().int().min(1).max(1000)

export const researchOutputSchema = z.strictObject({
  subject: ref.nullable(),
  facts: z.array(ref).max(30),
})
