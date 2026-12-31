/**
 * The premise of the work, from our stored synopsis: context, never news.
 *
 * @module domains/news/utils/story-input/premise
 */
import { holds } from '@news/utils/source-claims/words'
import type { CatalogContext, ReportedFacts } from './types'

export const PREMISE = 'Premise of '
const MAX_CHARS = 400

const CREDIT = /(?<!\s)\s*(?:\[Written by [^\]]*\]|\(Source:[^)]*\))/gi
const NOTES = /(?<!\s)\s*\b(?:Notes?|Included one-shots?):[\s\S]*$/
/** Texts that stand where no synopsis is. */
const EMPTY = /^\W*(?:no (?:synopsis|description|information)\b|unknown\b)/i
const SENTENCE = /(?<=[.!?]["”’')]?)(?<!\b(?:Mr|Mrs|Ms|Dr|St)\.)\s+/

/** Whole sentences only, as many as fit. */
const cut = (text: string): string => {
  let kept = ''
  for (const sentence of text.split(SENTENCE)) {
    const next = kept ? `${kept} ${sentence}` : sentence
    if (next.length > MAX_CHARS || !/[.!?]["”’')]?$/.test(sentence)) break
    kept = next
  }
  return kept
}

const clean = (synopsis: string) => {
  const text = synopsis
    .replace(CREDIT, '')
    .replace(NOTES, '')
    .replace(/\s+/g, ' ')
    .trim()
  return EMPTY.test(text) ? '' : cut(text)
}

/**
 * The entry may be that of the work a new one comes from, or of another one.
 */
const isOfWork = (
  { name, holds: { titles } }: CatalogContext,
  { work, aliases = [], relation, eventName }: ReportedFacts
) => {
  const own = [name, ...titles]
  const isNamed = (part: string) => own.some((title) => holds(title, part))
  if (relation === 'spin-off' && !(eventName && isNamed(eventName))) {
    return false
  }
  return !work || [work, ...aliases].some(isNamed)
}

export const premiseLines = (
  context: CatalogContext,
  name: string,
  facts: ReportedFacts
): string[] => {
  const text = isOfWork(context, facts) ? clean(context.synopsis ?? '') : ''
  return text ? [`${PREMISE}${name}: ${text}`] : []
}
