/**
 * What the second reading takes and answers.
 *
 * @module domains/ai/agents/news-checker/schema
 */
import { z } from 'zod'

const line = (max: number) => z.string().trim().min(1).max(max)

export const newsCheckerInputSchema = z.object({
  facts: z
    .array(z.object({ id: line(20), text: z.string().min(1) }))
    .min(1)
    .max(80),
  article: z.object({
    headline: z.string(),
    standfirst: z.string(),
    paragraphs: z.array(z.string()).max(60),
  }),
})

export const newsCheckerOutputSchema = z.strictObject({
  agrees: z.boolean(),
  findings: z
    .array(
      z.strictObject({
        kind: z.enum(['date', 'name', 'claim']),
        /** The sentence in doubt, copied from the article. */
        quote: line(600),
        reason: line(300),
      })
    )
    .max(8),
})
