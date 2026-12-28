/**
 * An article the system may publish goes without what is still wrong.
 *
 * @module domains/news/services/composer/trimmed
 */
import type { NewsDraft } from '@news/types'
import type { Reading } from '@news/utils/news-doubts'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import type { Judged, Look } from './read-whole'
import { isAllFound, type Verdicts } from './verdicts'

/** Pages with this much to tell deserve more than a note. */
const FULL_PAGES = 150
const MIN_WORDS = 120

const wordsIn = (texts: string[]) =>
  texts.join(' ').split(/\s+/).filter(Boolean).length

/** Flags that name a whole sentence, which no reader settles. */
const WHOLE = new Set(['copied', 'time', 'speech', 'leans', 'filler'])
export const markedIn = ({ checkFlags }: NewsDraft) =>
  checkFlags.flatMap(({ kind, text }) => (WHOLE.has(kind) ? [text] : []))

/** @returns The draft without what is still wrong, if it is an article yet */
export const trimmed = (
  { read, pruned }: Look,
  draft: NewsDraft,
  { reading, unsupported, checkFlags, found }: Verdicts
): Judged | null => {
  if (reading.status !== 'read') return null
  const quotes = [
    ...[...reading.findings, ...unsupported].map(({ quote }) => quote),
    ...markedIn(draft),
  ]
  // A rejected headline holds: no other one was read in its place.
  if (piecesOf([draft.title]).some((part) => quotes.includes(part))) return null
  const pages = read.sources?.pages.flatMap((page) => page.paragraphs) ?? []
  const next = pruned.without(
    quotes,
    checkFlags.filter(({ kind }) => !WHOLE.has(kind)),
    wordsIn(pages) >= FULL_PAGES ? MIN_WORDS : 0,
    draft
  )
  // A text put in place of what fell was read by nobody.
  if (!next || !isAllFound(next, found)) return null
  const judged = { ...reading, findings: [] }
  return { draft: next, reading: judged, unsupported: [], isTitleFound: true }
}
