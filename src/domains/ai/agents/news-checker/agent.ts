/**
 * A reading of a news draft against its source pages, by a model of another
 * family than its author, its editor and the other reader.
 *
 * @module domains/ai/agents/news-checker/agent
 */
import type { AiResult } from '@lib/ai'
import { AiError } from '@lib/ai/errors'
import { lineBlock } from '@ai/tools/line-block'
import { runLines } from '@ai/agents/news-writer/lines'
import {
  CHECKING_SHARE,
  modelsOf,
  nextTurn,
  turnAfter,
} from '@ai/agents/news-reader'
import type { z } from 'zod'
import { familyOf, relativesOf } from './family'
import { NEWS_CHECKER_INSTRUCTIONS } from './prompt'
import { newsCheckerInputSchema, newsCheckerOutputSchema } from './schema'
import type { NewsCheckerInput, NewsReadingResult } from './types'

/** Requesty needs all of it for one answer. */
const TIMEOUT_MS = 60_000
/** The source pages again, not the list of claims, then the article. */
const checkerPrompt = ({
  sources,
  catalog,
  sentences,
  asked,
}: z.output<typeof newsCheckerInputSchema>) =>
  [
    lineBlock('sources', [
      ...sources,
      ...catalog.map((text, index) => `C${index + 1} ${text}`),
    ]),
    lineBlock(
      'article',
      sentences.map((text, index) => `A${index + 1} ${text}`)
    ),
    `Answer for: ${asked.join(', ')}`,
  ].join('\n')

/** Who wrote or edited never checks: it would repeat its own mistakes. */
export interface Authors {
  writerProvider: string
  writerModel: string
  /** Models that reworded sentences of it. */
  editorModels?: readonly string[]
  /** The model that read it first; this run is then the second one. */
  firstReader?: string
  /** Requests the article has left. */
  maxAttempts?: number
}

/**
 * @returns The verdict, or why there is none; never throws.
 * @example
 * ```typescript
 * const result = await checkNewsArticle(input, {
 *   writerProvider: 'gemini',
 *   writerModel: 'gemini-3.5-flash-lite',
 * })
 * ```
 */
export const checkNewsArticle = async (
  input: NewsCheckerInput,
  { writerModel, editorModels = [], firstReader, maxAttempts }: Authors
): Promise<AiResult<NewsReadingResult>> => {
  // A writer behind a router could be any model: nobody can be told apart.
  const hands = [
    writerModel,
    ...editorModels,
    ...(firstReader === undefined ? [] : [firstReader]),
  ]
  if (!hands.every(familyOf)) {
    return { ok: false, error: new AiError('no-provider') }
  }
  const without = hands.flatMap(relativesOf)
  const turn =
    firstReader === undefined
      ? await nextTurn('reader')
      : turnAfter('reader', firstReader, without)
  const models = modelsOf('reader', turn, without)
  return runLines(
    {
      name: 'news-checker',
      instructions: NEWS_CHECKER_INSTRUCTIONS,
      inputSchema: newsCheckerInputSchema,
      outputSchema: newsCheckerOutputSchema,
      render: checkerPrompt,
      models,
      maxQuotaShare: CHECKING_SHARE,
      // Reasoning ate the whole ceiling of two readers: nothing was answered.
      isDirect: true,
      timeoutMs: TIMEOUT_MS,
      // An answer takes some 40, and up to 80 with the words it lacks.
      maxOutputTokens: 400 + 80 * input.asked.length,
    },
    input,
    // Each one of the list gets its turn, Requesty's whole minute included.
    { budgetMs: models.prefer.length * TIMEOUT_MS, maxAttempts }
  )
}
