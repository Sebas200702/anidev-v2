/**
 * An article the system may publish goes without what is still wrong.
 *
 * @module domains/news/services/composer/trimmed
 */
import type { NewsBlock, NewsDraft } from '@news/types'
import { withoutPastTeam } from '@news/utils/past-team'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { joinStray } from './orphans'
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

/** A paragraph the cut left with one sentence joins its neighbour. */
export const withoutStrays = (was: NewsDraft, is: NewsDraft): NewsDraft => {
  const whole = new Set(was.body.map((b) => ('text' in b ? b.text : '')))
  const isStray = (block: NewsBlock) =>
    block.type === 'paragraph' &&
    !whole.has(block.text) &&
    piecesOf([block.text]).length === 1
  // The flags left point at their block.
  if (is.checkFlags.length) return is
  const body = joinStray(is.body, isStray, (a, b) =>
    a.type === 'paragraph' && b.type === 'paragraph'
      ? { ...a, text: `${a.text} ${b.text}` }
      : null
  )
  return { ...is, body }
}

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
  // As much as the author was given: of another episode there is nothing to say.
  const { events, season } = read.built
  const pages = withoutPastTeam(
    read.sources?.pages ?? [],
    events,
    season
  ).flatMap((page) => page.paragraphs)
  const next = pruned.without(
    quotes,
    checkFlags.filter(({ kind }) => !WHOLE.has(kind)),
    wordsIn(pages) >= FULL_PAGES ? MIN_WORDS : 0,
    draft
  )
  // A text put in place of what fell was read by nobody.
  if (!next || !isAllFound(next, found)) return null
  const judged = { ...reading, findings: [] }
  return {
    draft: withoutStrays(draft, next),
    reading: judged,
    unsupported: [],
    isTitleFound: true,
  }
}
