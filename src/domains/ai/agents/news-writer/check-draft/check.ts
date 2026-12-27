/**
 * Checks a draft against its input without AI, for the reviewer's page.
 *
 * @module domains/ai/agents/news-writer/check-draft/check
 */
import type { NewsArticle, NewsWriterInput } from '@ai/agents/news-writer/types'
import { findingsOf, knowledgeOf } from './findings'
import type { DraftWarning } from './types'

/**
 * @returns Warnings in reading order; none does not mean the draft is true.
 */
export const checkNewsDraft = (
  input: NewsWriterInput,
  draft: NewsArticle
): DraftWarning[] => {
  const known = knowledgeOf(input)
  const at = (
    paragraph: DraftWarning['paragraph'],
    text: string,
    isHeading = false
  ) =>
    findingsOf(text, known, isHeading).map((found) => ({ paragraph, ...found }))
  const ids = new Set([...input.facts, ...input.catalog].map(({ id }) => id))
  const body = draft.body.flatMap(
    ({ subheading, text, factIds }, paragraph): DraftWarning[] => [
      ...at(paragraph, subheading ?? '', true),
      ...at(paragraph, text),
      ...factIds
        .filter((id) => !ids.has(id))
        .map((id) => ({ paragraph, kind: 'fact-id' as const, text: id })),
      ...(factIds.length
        ? []
        : [{ paragraph, kind: 'no-fact' as const, text: '' }]),
    ]
  )
  return [
    ...at('headline', draft.headline, true),
    ...at('standfirst', draft.standfirst),
    ...body,
  ]
}
