/**
 * One request reads the pages of a story and writes its article: the claims,
 * which code verifies, and paragraphs that name where they come from.
 *
 * @module domains/ai/agents/news-author/agent
 */
import type { AiResult } from '@lib/ai'
import { AiError } from '@lib/ai/errors'
import { z } from 'zod'
import { modelsOf, nextTurn, WRITING_SHARE } from '@ai/agents/news-reader'
import { type LineOptions, runLines } from '@ai/agents/news-writer/lines'
import { plainAnswer } from '@ai/agents/news-writer/plain-typography'
import { readSourceTool, type SourcePage } from '@ai/tools'
import { lineBlock } from '@ai/tools/line-block'
import { parseReading } from './claim-line'
import { NEWS_AUTHOR_INSTRUCTIONS } from './prompt'
import { newsAuthorOutputSchema } from './schema'
import type { Authored } from './types'
import { withWrittenDates } from './written-dates'

const TIMEOUT_MS = 60_000
/** A whole turn each: hung models leave the next one its own. */
const BUDGET_MS = 4 * TIMEOUT_MS

/** With the pages, instructions and answer, under 8,000 tokens a minute. */
const MAX_CATALOG_BYTES = 1000

/** `C1`, `C2`... in order, cut from the end. */
const catalogLines = (catalog: readonly { text: string }[]) => {
  let left = MAX_CATALOG_BYTES
  return catalog.flatMap(({ text }, index) => {
    const line = `C${index + 1} ${text}`
    left -= Buffer.byteLength(line) + 1
    return left >= 0 ? [line] : []
  })
}

/** Below this many words of fact no length is asked. */
const MIN_WORDS = 150
/** A comment is nothing to tell. */
const SPEECH = /(?:^["'])|(?:\b(?:I|I'm|I've|my|we|We're|We've)\b)/

/** The words of the pages that hold facts, comments apart. */
export const usableWords = (pages: readonly SourcePage[]) =>
  pages
    .flatMap(({ paragraphs }) => paragraphs.slice(1))
    .filter((text) => !SPEECH.test(text))
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length

const tens = (words: number) => Math.round(words / 10) * 10

/** No more than the pages can fill, so nothing is padded. */
const lengthLine = (pages: readonly SourcePage[]) => {
  const words = usableWords(pages)
  if (words < MIN_WORDS) return []
  const [low, high] = [Math.min(300, words * 0.8), Math.min(400, words)]
  // A bare number of words gets half of them: parts to fill get them all.
  const parts = Math.max(3, Math.round(low / 60))
  return [
    `Length: ${tens(low)} to ${tens(high)} words. Some ${parts} paragraphs of 60 words, each if the pages tell of it: the news; others taking part; dates and where to watch; the story; who made it and its history. Each fact once, no summing up, comment or word on what is not known: stop where the facts end.`,
  ]
}

/**
 * @param catalog - What our catalog says of the work: context, never news
 * @returns The claims and the article, or why there are none; never throws
 */
export const authorNewsArticle = async (
  pages: readonly SourcePage[],
  catalog: readonly { text: string }[],
  {
    signal,
    budgetMs = BUDGET_MS,
    maxAttempts,
    exclude = [],
    rule = '',
  }: LineOptions & {
    /** The rule of this kind of news. */
    rule?: string
    /** Models whose answer was already thrown away. */
    exclude?: string[]
  } = {}
): Promise<AiResult<Authored>> => {
  const sources = pages.map(({ number }) => number)
  // We call the tool: a model that asks for it spends one more request.
  const shown = await readSourceTool(pages, null).call({ sources })
  if (!shown.startsWith('<data id=')) {
    return { ok: false, error: new AiError('invalid-input') }
  }
  const lines = catalogLines(catalog)
  const prompt = [
    shown,
    ...(lines.length ? [lineBlock('catalog', lines)] : []),
    ...lengthLine(pages),
  ].join('\n')
  const answer = await runLines(
    {
      name: 'news-author',
      instructions: [NEWS_AUTHOR_INSTRUCTIONS, rule].filter(Boolean).join('\n'),
      inputSchema: z.object({}),
      outputSchema: newsAuthorOutputSchema,
      render: () => prompt,
      models: modelsOf('author', await nextTurn('author'), exclude),
      maxQuotaShare: WRITING_SHARE,
      timeoutMs: TIMEOUT_MS,
      // Ten claims and 400 words; some models write long quotes.
      maxOutputTokens: 2400,
    },
    {},
    { signal, budgetMs, maxAttempts }
  )
  const result = plainAnswer(answer)
  if (!result.ok) return result
  const { claims, headline, standfirst, body } = result.output
  const article = {
    headline: withWrittenDates(headline),
    standfirst: withWrittenDates(standfirst),
    body: body.map((part) => ({ ...part, text: withWrittenDates(part.text) })),
  }
  return { ...result, output: { ...parseReading(claims, sources), article } }
}
