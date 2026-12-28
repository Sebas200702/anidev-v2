/**
 * What must be resolved before publishing, against what is worth a look. On
 * screen only: the publishing gate has its own rules. The line above the
 * article and the queue label both read it here.
 *
 * @module domains/news/utils/review-doubts/severity
 */
import type { NewsStoryType } from '@news/types'
import type { Doubt, DoubtCode } from '@news/utils/news-doubts'
import type { FactRow } from '@news/utils/review-view'

export interface Story {
  /** Whether there is any catalog entry to pick. */
  hasEntries?: boolean
  /** The headline: an unmatched one is the main claim. */
  title?: string
  facts?: FactRow[]
}

const BLOCKING = new Set<DoubtCode>([
  'type',
  'template',
  'no-entry',
  'deceased',
  'unconfirmed',
  'headline',
  'reading',
  'contact',
  'adult',
  'orders',
  'no-facts',
  'no-reading',
  'facts-changed',
  'sources-changed',
  'empty',
  'language',
  'error',
])

/**
 * A disagreement, a date the facts do not give, old news told as new, and words
 * of the page that no edit could turn into ours.
 */
const BLOCKING_KINDS = new Set(['source-conflict', 'date', 'known', 'copied'])

/** Of a sentence nobody found: too harmful to publish by mistake. */
const HARMFUL = new Set(['grave', 'denied'])

const wordsOf = (text: string) =>
  ` ${(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(' ')} `

/** Whether a reported date holds these words. A bare number proves nothing. */
export const isReportedDate = (
  { code, kind, quote }: Doubt,
  facts: FactRow[] = []
): boolean => {
  if (code !== 'flag' || kind !== 'date' || !quote) return false
  if (/^\d+$/.test(quote.trim())) return false
  return facts.some(
    ({ name, value }) =>
      (name === 'Date' || value.startsWith('Date:')) &&
      wordsOf(value).includes(wordsOf(quote))
  )
}

export const isBlocking = (doubt: Doubt, story: Story = {}): boolean => {
  const { code, kind, quote } = doubt
  if (code === 'flag') {
    return BLOCKING_KINDS.has(kind ?? '') && !isReportedDate(doubt, story.facts)
  }
  // The headline is on the page: nothing to correct, only to approve.
  if (code === 'deceased' && kind === 'told') return false
  if (code === 'unconfirmed' && kind === 'found') return false
  if (code === 'unsupported') {
    if (kind?.startsWith('found-')) return false
    // The editor wrote it: shown, and no bar.
    if (kind === 'unchecked') return false
    if (HARMFUL.has(kind ?? '')) return true
    const title = story.title?.toLowerCase()
    return !!quote && !!title?.includes(quote.toLowerCase())
  }
  if (code === 'no-entry') return story.hasEntries !== false
  return BLOCKING.has(code)
}

/** Most serious first; a flag goes by its kind. */
const RANK = [
  'deceased',
  'type',
  'no-facts',
  'facts-changed',
  'flag:source-conflict',
  'reading',
  'unconfirmed',
  'headline',
  'flag:known',
  'flag:date',
  'flag:copied',
  'contact',
  'orders',
  'adult',
  'empty',
  'language',
  'error',
  'sources-changed',
  'no-entry',
  'template',
  'flag:phrase',
  'flag:quote',
  'flag:name',
  'flag:number',
  'flag:spelling',
  'flag:time',
  'flag:speech',
  'flag:leans',
  'flag:filler',
  'flag:no-fact',
  'flag:fact-id',
  'flag:reported',
  'unsupported',
  'no-reading',
  'no-artwork',
  'cut',
]

/** Lower is more serious, and what blocks is always before what does not. */
export const rankOf = (doubt: Doubt, story: Story = {}): number => {
  const kind = isReportedDate(doubt, story.facts) ? 'reported' : doubt.kind
  const key = doubt.code === 'flag' ? `flag:${kind}` : doubt.code
  const at = RANK.indexOf(key)
  const place = at === -1 ? RANK.length : at
  return isBlocking(doubt, story) ? place : place + RANK.length + 1
}

/** An obituary waits for a person, whatever its row says. */
export const asHeld = (doubts: Doubt[], type?: NewsStoryType): Doubt[] =>
  type === 'obituary' && !doubts.some((d) => d.code === 'type')
    ? [{ code: 'type', kind: 'death' }, ...doubts]
    : doubts
