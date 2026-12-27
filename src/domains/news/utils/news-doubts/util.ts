/**
 * The gate of an automatic publication. Pure: an empty list publishes.
 *
 * @module domains/news/utils/news-doubts/util
 */
import type { NewsStoryType } from '@news/types'
import { deceasedNote } from '@news/utils/deceased'
import { publishBlocker } from '@news/utils/publish-rules'
import { holdsContact } from './contact'
import type { Doubt, DoubtCode, GateInput } from './types'
import { unconfirmed } from './unconfirmed'

export const DAILY_AUTO_LIMIT = 10

/** News about real people, or without a clear form. */
export const isForPeople = (type: NewsStoryType): boolean =>
  ['obituary', 'interview', 'industry', 'other'].includes(type)

const flagDoubts = ({ draft }: GateInput): Doubt[] =>
  draft.checkFlags.map(({ kind, text }) => ({
    code: 'flag',
    kind,
    ...(text && { quote: text }),
  }))

const readingDoubts = ({ draft, type, reading }: GateInput): Doubt[] => {
  if (reading.status === 'read') {
    return reading.findings.map(({ kind, quote, reason }) => ({
      code: 'reading',
      kind,
      quote,
      detail: reason,
    }))
  }
  const isDue = draft.composedBy === 'model' && !isForPeople(type)
  return isDue && reading.status === 'failed' ? [{ code: 'no-reading' }] : []
}

const textsOf = ({ draft }: GateInput): string[] => [
  draft.title,
  draft.standfirst,
  ...draft.body.flatMap((block) => {
    if (block.type === 'list') return block.items
    return 'text' in block ? [block.text] : []
  }),
]

/** A note reads best beside the full sentence, not on the headline. */
const bodyFirst = (input: GateInput) => {
  const [title, ...rest] = textsOf(input)
  return [...rest, title]
}

export const deceasedDoubts = (names: string[] = []): Doubt[] =>
  names.length > 0 ? [{ code: 'deceased', detail: deceasedNote(names) }] : []

const noEntry = ({ unclearEntry }: GateInput): Doubt => ({
  code: 'no-entry',
  ...(unclearEntry && { detail: unclearEntry }),
})

export const newsDoubts = (input: GateInput): Doubt[] => {
  const { draft, language, isAdult } = input
  const blocker = publishBlocker({ ...draft, language, isAdult })
  const hasOpening = draft.body.some(
    (block) => block.type === 'artwork' && block.place === 'opening'
  )
  const isPersonal = input.events?.some((event) =>
    ['business', 'death'].includes(event)
  )
  const rules: [boolean, DoubtCode][] = [
    [draft.composedBy === 'template', 'template'],
    [isForPeople(input.type) || isPersonal === true, 'type'],
    [!hasOpening, 'no-artwork'],
    [holdsContact(textsOf(input)), 'contact'],
    [input.isSuspicious === true, 'orders'],
    [!input.isStillShown, 'sources-changed'],
    [input.hasFailed, 'error'],
    [!input.isAutoOn, 'auto-off'],
    [input.publishedToday >= DAILY_AUTO_LIMIT, 'daily-limit'],
  ]
  const doubts: Doubt[] = [
    ...flagDoubts(input),
    ...readingDoubts(input),
    ...(input.unsupported ?? []).map((quote) => ({
      code: 'unsupported' as const,
      quote,
    })),
    ...deceasedDoubts(input.deceased),
    ...unconfirmed(input.main, bodyFirst(input)),
    ...(blocker ? [{ code: blocker }] : []),
    ...(input.hasSureMain ? [] : [noEntry(input)]),
    ...rules.flatMap(([holds, code]) => (holds ? [{ code }] : [])),
  ]
  // The reading is skipped for drafts held anyway; none publishes unread.
  const isUnread =
    input.reading.status === 'skipped' &&
    draft.composedBy === 'model' &&
    !isForPeople(input.type)
  return doubts.length === 0 && isUnread ? [{ code: 'no-reading' }] : doubts
}
