/**
 * What code and the second reader say together of each open sentence. Pure.
 *
 * Found and without a fault, it is no doubt at all. Found with a fault, it is
 * a detail for the editor that still keeps the draft from publishing itself.
 * Not found, it is an alert.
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

export const verdictsOf = (
  draft: NewsDraft,
  { sentences, isHeldBy, hasNumber }: Open,
  seen: SecondReading,
  /** Grave ones, or denied of somebody: always in sight. */
  holding: readonly string[],
  /**
   * The draft may publish itself: every sentence of it, the headline and the
   * summary too, needs the reader's own word, whatever a page seems to say.
   */
  isWhole = false
): Verdicts => {
  const { checkFlags } = draft
  if (seen.status !== 'read') {
    // What code knows by itself needs no reader to be told.
    const unsupported = [...sentences]
      .filter(([text, fault]) => fault || holding.includes(text))
      .map(([quote, fault]) => ({ quote, ...(fault && { kind: fault }) }))
    const { status } = seen
    return { reading: { status }, unsupported, checkFlags, found: new Set() }
  }
  const found = new Set<string>()
  const findings: Extract<Reading, { status: 'read' }>['findings'] = []
  const unsupported: Unsupported[] = []
  const toldAsNew = new Set(
    checkFlags
      .filter(({ kind }) => kind === 'known')
      .flatMap((flag) => under(draft, flag))
  )
  // What a page says by itself, and our catalog held before: a look, no alarm.
  for (const quote of toldAsNew) {
    if (!isWhole && !sentences.has(quote)) {
      unsupported.push({ quote, kind: 'found-known' })
    }
  }
  // One the reader rejects is told even when a page seems to say it.
  const rejected = [...seen.answers].filter(
    ([text, { verdict }]) => verdict === 'not supported' && !sentences.has(text)
  )
  const asked = new Map<string, Fault | null>([
    ...(isWhole ? piecesOf(textsOf(draft)) : []).map(
      (text) => [text, null] as const
    ),
    ...rejected.map(([text]) => [text, null] as const),
    ...sentences,
  ])
  for (const [quote, fault] of asked) {
    const answer = seen.answers.get(quote)
    // One that misses a year its own places give read badly: no accusation.
    const isMisread =
      !!answer && !fault && !!hasNumber?.(answer.missing, answer.places)
    if (answer?.verdict === 'not supported' && !isMisread) {
      const { missing } = answer
      findings.push({
        kind: 'claim',
        quote,
        reason: missing
          ? `Not found: “${missing}”`
          : 'Not found in the sources',
      })
      continue
    }
    const isFound =
      answer?.verdict === 'supported' &&
      isHeldBy(quote, answer.places) &&
      // One reader's word never publishes.
      (answer.alsoIn ? isHeldBy(quote, answer.alsoIn) : !isWhole)
    if (!isFound) {
      const isHarmful = fault && HARMFUL.has(fault)
      unsupported.push({ quote, kind: isHarmful ? fault : 'unread' })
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
    reading: { status: 'read', findings, ...(isWhole && { isWhole }) },
    unsupported,
    checkFlags: checkFlags.filter((flag) => {
      const pieces = SETTLED.has(flag.kind) ? under(draft, flag) : []
      const isOpen = (piece: string) =>
        sentences.has(piece) && !found.has(piece)
      return !pieces.length || pieces.some(isOpen)
    }),
    found,
  }
}
