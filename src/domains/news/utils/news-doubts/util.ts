/**
 * The gate of an automatic publication. Pure: an empty list publishes.
 *
 * @module domains/news/utils/news-doubts/util
 */
import type { NewsStoryType } from '@news/types'
import { deceasedNote, isDeceased } from '@news/utils/deceased'
import { publishBlocker } from '@news/utils/publish-rules'
import { holdsContact } from './contact'
import type { Doubt, DoubtCode, GateInput } from './types'
import { unconfirmed } from './unconfirmed'

export const DAILY_AUTO_LIMIT = 10

/** News about real people, or without a clear form. */
const isForPeople = (type: NewsStoryType): boolean =>
  ['obituary', 'interview', 'industry', 'other'].includes(type)

const flagDoubts = ({ draft }: GateInput): Doubt[] =>
  draft.checkFlags.map(({ kind, text }) => ({
    code: 'flag',
    kind,
    ...(text && { quote: text }),
  }))

/** Read or not, whoever reviews it is told. */
const readingDoubts = ({ draft, reading }: GateInput): Doubt[] => {
  if (reading.status === 'read') {
    return reading.findings.map(({ kind, quote, reason }) => ({
      code: 'reading',
      kind,
      quote,
      detail: reason,
    }))
  }
  const isDue = draft.composedBy === 'model'
  return isDue ? [{ code: 'no-reading' }] : []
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

/**
 * @param texts - Of the article: where it calls every one of them dead itself,
 *   the note is information and no alarm
 */
export const deceasedDoubts = (
  names: string[] = [],
  texts: string[] = []
): Doubt[] => {
  if (names.length === 0) return []
  const isTold = names.every((name) => isDeceased(name, texts))
  return [
    {
      code: 'deceased',
      ...(isTold && { kind: 'told' }),
      detail: deceasedNote(names),
    },
  ]
}

const namedDead = ({ deceased = [], isUnattended, ...input }: GateInput) => {
  const text = textsOf(input as GateInput).join(' ')
  return deceased.filter(
    (name) =>
      !isUnattended || name.split(' ').some((part) => text.includes(part))
  )
}

const noEntry = ({ unclearEntry }: GateInput): Doubt => ({
  code: 'no-entry',
  ...(unclearEntry && { detail: unclearEntry }),
})

/** Why the system never publishes a story of this kind, told once. */
export const typeDoubts = ({
  type,
  events = [],
  grave,
}: Pick<GateInput, 'type' | 'events' | 'grave'>): Doubt[] => {
  if (type === 'obituary' || events.includes('death')) {
    return [{ code: 'type', kind: 'death' }]
  }
  if (grave) return [{ code: 'type', ...grave }]
  const isHeld = isForPeople(type) || events.includes('business')
  return isHeld ? [{ code: 'type' }] : []
}

const isUnsummed = ({ composedBy, standfirst }: GateInput['draft']) =>
  composedBy === 'model' && !standfirst.trim()

export const newsDoubts = (input: GateInput): Doubt[] => {
  const { draft, language, isAdult } = input
  const blocker = publishBlocker({ ...draft, language, isAdult })
  const hasOpening = draft.body.some(
    (block) => block.type === 'artwork' && block.place === 'opening'
  )
  const rules: [boolean, DoubtCode][] = [
    [draft.composedBy === 'template', 'template'],
    [!hasOpening && !input.isUnattended, 'no-artwork'],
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
    ...(input.unsupported ?? []).map((sentence) => ({
      code: 'unsupported' as const,
      ...sentence,
    })),
    ...deceasedDoubts(namedDead(input), textsOf(input)).filter(
      ({ kind }) => !input.isUnattended || kind !== 'told'
    ),
    ...unconfirmed(input.main, bodyFirst(input), input.isTitleFound),
    ...(blocker ? [{ code: blocker }] : []),
    // Lists and search engines show it: a person writes one.
    ...(blocker !== 'empty' && isUnsummed(draft)
      ? [{ code: 'empty' as const, detail: 'The summary is missing' }]
      : []),
    ...(input.hasSureMain || (input.isUnattended && input.hasNoEntry)
      ? []
      : [noEntry(input)]),
    ...typeDoubts(input),
    ...rules.flatMap(([holds, code]) => (holds ? [{ code }] : [])),
  ]
  return doubts
}
