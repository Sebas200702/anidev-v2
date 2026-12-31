/**
 * Whether a page tells of the story's work where its main claim stands.
 *
 * @module domains/news/utils/source-claims/page-work
 */
import type { QuotedClaim } from '@ai/agents'
import type { SourcePage } from '@ai/tools'
import type { ReportedFacts } from '@news/utils/story-input'
import { titleOf } from './about'
import { holdsWork } from './work-names'

/** The names code knows; `subject` is that of the linked entry. */
export type KnownWork = Pick<
  ReportedFacts,
  'work' | 'aliases' | 'nativeTitle' | 'eventName'
> & { subject?: string | null }

/** The headline and the paragraphs that open the article. */
const OPENING = 3
const MIN_SHORT = 4

/** `Frieren: Beyond Journey's End` is also just Frieren. */
export const formsOf = (title: string): string[] => {
  const name = titleOf(title)
  const [short] = name.split(/: | [-–—] /)
  return short.length >= MIN_SHORT ? [title, name, short] : [title, name]
}

/** With no name known there is nothing to compare. */
export const isOfWork = (
  { source, paragraph }: QuotedClaim,
  pages: readonly SourcePage[],
  { work, aliases = [], nativeTitle, eventName, subject }: KnownWork
): boolean => {
  const names = [work, subject, nativeTitle, eventName, ...aliases].flatMap(
    (title) => (title ? formsOf(title) : [])
  )
  const paragraphs =
    pages.find(({ number }) => number === source)?.paragraphs ?? []
  const texts = [
    paragraphs[paragraph - 1] ?? '',
    ...paragraphs.slice(0, OPENING),
  ]
  return (
    names.length === 0 ||
    texts.some((text) => names.some((name) => holdsWork(text, name)))
  )
}
