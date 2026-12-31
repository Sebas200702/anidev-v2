/**
 * What code and the second reader say together of each open sentence. Pure.
 *
 * Found without a fault is no doubt; found with one, a detail for the editor
 * that still holds the draft. Not found is an alert.
 *
 * @module domains/news/services/composer/verdicts
 */
import type { NewsCheckFlag, NewsDraft } from '@news/types'
import type { Reading, Unsupported } from '@news/utils/news-doubts'
import { pointsAt } from '@news/utils/prune-draft/flags'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import type { Fault } from '@news/utils/support'
import type { Open } from './open'
import type { SecondReading } from './reading'
import { textsOf } from './texts'

export interface Verdicts {
  reading: Reading
  /** Details: they hold the draft and accuse no one. */
  unsupported: Unsupported[]
  /** Without the flags on what the reader found. */
  checkFlags: NewsCheckFlag[]
  found: ReadonlySet<string>
}

/** `S1P2` as an editor counts. */
const inWords = (place: string) => {
  const [, page, at] = /^S(\d+)P(\d+)$/.exec(place) ?? []
  return page ? `source ${page}, paragraph ${at}` : 'our catalog'
}
const placed = (places: string[]) =>
  `Found in ${[...new Set(places.map(inWords))].slice(0, 3).join('; ')}`

/** Whatever a reader says or not, these wait for a person. */
const HARMFUL = new Set<Fault | null>(['grave', 'denied'])

/** What a place settles: whether the word stands there. */
const SETTLED = new Set(['name', 'number', 'date', 'known'])

const textOf = (draft: NewsDraft, block: NewsCheckFlag['block']): string => {
  if (block === 'headline') return draft.title
  if (block === 'standfirst') return draft.standfirst
  const part = block === null ? undefined : draft.body[block]
  if (part?.type === 'list') return part.items.join(' ')
  return part && 'text' in part ? part.text : ''
}

/** The sentences of its block that a flag points at. */
const under = (draft: NewsDraft, flag: NewsCheckFlag) =>
  piecesOf([textOf(draft, flag.block)]).filter((piece) =>
    pointsAt(flag, flag.block, piece)
  )

/** Both readers support every sentence of it. */
export const isAllFound = (draft: NewsDraft, found: ReadonlySet<string>) =>
  piecesOf(textsOf(draft)).every((piece) => found.has(piece))

type Read = Extract<SecondReading, { status: 'read' }>
type Answer = NonNullable<ReturnType<Read['answers']['get']>>

const isBorne = (quote: string, answer: Answer, isHeldBy: Open['isHeldBy']) =>
  answer.verdict === 'supported' &&
  isHeldBy(quote, answer.places) &&
  // One reader's word never publishes.
  !!answer.alsoIn &&
  isHeldBy(quote, answer.alsoIn)

const claimOf = (quote: string, missing: string) => ({
  kind: 'claim' as const,
  quote,
  reason: missing ? `Not found: “${missing}”` : 'Not found in the sources',
})

/** What code knows by itself needs no reader to be told. */
const unread = (
  sentences: Open['sentences'],
  checkFlags: NewsCheckFlag[],
  status: Exclude<SecondReading['status'], 'read'>
): Verdicts => {
  const unsupported = [...sentences]
    .filter(([, fault]) => fault)
    .map(([quote, fault]) => ({ quote, ...(fault && { kind: fault }) }))
  return { reading: { status }, unsupported, checkFlags, found: new Set() }
}

/** A harmful fault keeps its name; anything else is only not read. */
const heldAs = (fault: Fault | null) =>
  fault && HARMFUL.has(fault) ? fault : 'unread'

/** @returns The flags, without those on a word the reader found */
const stillOpen = (
  draft: NewsDraft,
  sentences: Open['sentences'],
  found: ReadonlySet<string>
) =>
  draft.checkFlags.filter((flag) => {
    const pieces = SETTLED.has(flag.kind) ? under(draft, flag) : []
    const isOpen = (piece: string) => sentences.has(piece) && !found.has(piece)
    return !pieces.length || pieces.some(isOpen)
  })

export const verdictsOf = (
  draft: NewsDraft,
  { sentences, isHeldBy, hasNumber }: Open,
  seen: SecondReading
): Verdicts => {
  const { checkFlags } = draft
  if (seen.status !== 'read') return unread(sentences, checkFlags, seen.status)
  const found = new Set<string>()
  const findings: Extract<Reading, { status: 'read' }>['findings'] = []
  const unsupported: Unsupported[] = []
  const toldAsNew = new Set(
    checkFlags
      .filter(({ kind }) => kind === 'known')
      .flatMap((flag) => under(draft, flag))
  )
  const asked = new Map<string, Fault | null>([
    // Every sentence, the headline and the summary too, needs a reader's word.
    // Only those of this draft: an answer may be of one a repair took away.
    ...piecesOf(textsOf(draft)).map((text) => [text, null] as const),
    ...sentences,
  ])
  for (const [quote, fault] of asked) {
    const answer = seen.answers.get(quote)
    // One that misses a year its own places give read badly: no accusation.
    const isMisread =
      !!answer && !fault && !!hasNumber?.(answer.missing, answer.places)
    if (answer?.verdict === 'not supported' && !isMisread) {
      findings.push(claimOf(quote, answer.missing))
      continue
    }
    if (!answer || !isBorne(quote, answer, isHeldBy)) {
      unsupported.push({ quote, kind: heldAs(fault) })
      continue
    }
    found.add(quote)
    const kind = fault ?? (toldAsNew.has(quote) ? 'known' : null)
    if (kind) {
      const detail = placed(answer.places)
      unsupported.push({ quote, kind: `found-${kind}`, detail })
    }
  }
  return {
    reading: { status: 'read', findings },
    unsupported,
    checkFlags: stillOpen(draft, sentences, found),
    found,
  }
}
