/**
 * Fixes the few sentences of a draft that have a problem, each told with its
 * reason and the facts or page lines it needs.
 *
 * @module domains/ai/agents/news-editor/agent
 */
import type { AiResult } from '@lib/ai'
import { z } from 'zod'
import { modelsOf, nextTurn, WRITING_SHARE } from '@ai/agents/news-reader'
import { runLines } from '@ai/agents/news-writer/lines'
import { plainAnswer } from '@ai/agents/news-writer/plain-typography'
import { plain } from '@ai/agents/news-writer/schema'
import { lineBlock } from '@ai/tools/line-block'

const INSTRUCTIONS = `You are the editor of a news desk. Each numbered sentence has a problem, told under it, and the facts it needs.
Return each sentence fixed, in the same order; return "" for one that cannot be fixed with those facts.
- copied: the words in quotes stand in the page in that very order. Turn the sentence around: start it with another part, use other verbs, split or join its clauses. Never five words in a row the same, names apart. Example: "The studio said the film will open in theaters across Japan on May 3" becomes "Theaters across Japan get the film on May 3, according to the studio".
- Every fixed sentence reads by itself: it names its subject and has a verb.
- a guessed pronoun: when the name stands in the sentence already, drop the pronoun, never write the name twice.
- counts time from today ("currently", "this week"): take only that phrase out. Never put a date in its place.
- Fix only the problem told. Keep every other name, number, date, "not", "only", "reportedly", "planned", "will" and "may".
- Take names, numbers and dates only from the sentence or its facts, and a date only for the event it belongs to. Add no other fact.`

const problem = z.object({
  sentence: z.string().max(600),
  reasons: z.array(z.string().max(200)).min(1).max(6),
  facts: z.array(z.string().max(200)).max(20),
})
const inputSchema = z.object({ problems: z.array(problem).min(1).max(20) })
const outputSchema = z.strictObject({
  sentences: z.array(z.union([plain(600), z.literal('')])).max(20),
})

export type EditProblem = z.input<typeof problem>

const render = ({ problems }: z.output<typeof inputSchema>) =>
  lineBlock(
    'sentences',
    problems.flatMap(({ sentence, reasons, facts }, index) => [
      `${index + 1}. ${sentence}`,
      `problem: ${reasons.join('; ')}`,
      ...(facts.length ? [`facts: ${facts.join(' | ')}`] : []),
    ])
  )

export interface EditOptions {
  /** A copy is among them: the small model seldom turns one around. */
  isRetry?: boolean
  maxAttempts?: number
}

/** @returns The sentences fixed, `""` for a dropped one; never throws */
export const editSentences = async (
  problems: EditProblem[],
  { isRetry = false, maxAttempts }: EditOptions = {}
): Promise<AiResult<z.output<typeof outputSchema>>> => {
  // What the small one seldom fixes goes to the big one.
  const turn = isRetry ? 1 : await nextTurn('editor')
  return plainAnswer(
    await runLines(
      {
        name: 'news-editor',
        instructions: INSTRUCTIONS,
        inputSchema,
        outputSchema,
        render,
        models: modelsOf('editor', turn),
        maxQuotaShare: WRITING_SHARE,
        timeoutMs: 30_000,
        // A sentence takes up to 60.
        maxOutputTokens: 300 + 60 * problems.length,
      },
      { problems },
      { budgetMs: 60_000, maxAttempts }
    )
  )
}
