/**
 * What the second reading takes and answers.
 *
 * @module domains/ai/agents/news-checker/schema
 */
import { z } from 'zod'

const lines = z.array(z.string().trim().min(1))

export const newsCheckerInputSchema = z.object({
  /** The pages as `read_source` shows them. */
  sources: lines.min(1).max(200),
  /** What our catalog adds, one fact each. */
  catalog: lines.max(40),
  /** The article sentence by sentence, the headline first. */
  sentences: lines.min(1).max(60),
})

/** Numbers only: nothing of a page can come back through it. */
export const newsCheckerOutputSchema = z.strictObject({
  agrees: z.boolean(),
  wrong: z.array(z.number().int().min(1).max(60)).max(60),
})
