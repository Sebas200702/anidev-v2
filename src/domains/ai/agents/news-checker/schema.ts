/**
 * What the second reading takes and answers.
 *
 * @module domains/ai/agents/news-checker/schema
 */
import { z } from 'zod'

const lines = z.array(z.string().trim().min(1))
const MAX_SENTENCES = 80
export const MAX_ASKED = 60
const number = z.number().int().min(1).max(MAX_SENTENCES)

export const newsCheckerInputSchema = z.object({
  /** The pages as `read_source` shows them. */
  sources: lines.min(1).max(200),
  /** What our catalog adds, one fact each. */
  catalog: lines.max(60),
  /** The article sentence by sentence, the headline first. */
  sentences: lines.min(1).max(MAX_SENTENCES),
  /** Numbers of the sentences that need an answer. */
  asked: z.array(number).min(1).max(MAX_ASKED),
})

/** The places and the lack come first: the verdict follows from them. */
const answer = z.strictObject({
  number,
  /** `S1P2` or `C1`. */
  places: z.array(z.string().regex(/^(S\d{1,2}P\d{1,3}|C\d{1,2})$/)).max(12),
  /**
   * Words of the article, never of a page: whoever reads the answer keeps them
   * only when the sentence holds them.
   */
  missing: z.string().max(300).default(''),
  verdict: z.enum(['supported', 'not supported', 'unclear']),
})

/** No length on the list: Gemini refuses the schema, "too many states". */
export const newsCheckerOutputSchema = z.strictObject({
  answers: z.array(answer),
})
