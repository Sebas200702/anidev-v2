/**
 * An article nobody will review: two readers read all of it, what fails is
 * repaired once and read again, and what fails then goes.
 *
 * @module domains/news/services/composer/read-alone
 */
import type { NewsDraft } from '@news/types'
import type { Reading, Unsupported } from '@news/utils/news-doubts'
import type { pruneStory } from '@news/utils/prune-draft'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { newLedger } from './ledger'
import { namesOf } from './names'
import { openIn, vetoed } from './open'
import { placesOf } from './places'
import type { SecondReading } from './reading'
import { repairDraft } from './repair'
import type { ReadStory } from './sources'
import { textsOf } from './texts'
import { readTwice } from './two-readers'
import { type Verdicts, verdictsOf } from './verdicts'

export interface Judged {
  draft: NewsDraft
  reading: Reading
  unsupported: Unsupported[]
  isTitleFound?: boolean
}

export interface Look {
  read: ReadStory
  draft: NewsDraft
  pruned: ReturnType<typeof pruneStory>
  /** The switch is on and nobody asked for this rewrite. */
  isAutomatic: boolean
}

/** Pages with this much to tell deserve more than a note. */
const FULL_PAGES = 150
const MIN_WORDS = 120
const SKIPPED: Reading = { status: 'skipped' }

const wordsIn = (texts: string[]) =>
  texts.join(' ').split(/\s+/).filter(Boolean).length

const copiedIn = ({ checkFlags }: NewsDraft) =>
  checkFlags.flatMap(({ kind, text }) => (kind === 'copied' ? [text] : []))

/** @returns The draft without what is still wrong, if it is an article yet */
const trimmed = (
  { read, pruned }: Look,
  draft: NewsDraft,
  { reading, unsupported, checkFlags, found }: Verdicts
): Judged | null => {
  if (reading.status !== 'read') return null
  const quotes = [
    ...[...reading.findings, ...unsupported].map(({ quote }) => quote),
    ...copiedIn(draft),
  ]
  // A rejected headline holds: no other one was read in its place.
  if (piecesOf([draft.title]).some((part) => quotes.includes(part))) return null
  const pages = read.sources?.pages.flatMap((page) => page.paragraphs) ?? []
  const next = pruned.without(
    quotes,
    checkFlags.filter(({ kind }) => kind !== 'copied'),
    wordsIn(pages) >= FULL_PAGES ? MIN_WORDS : 0,
    draft
  )
  // A text put in place of what fell was read by nobody.
  const isRead =
    !!next && piecesOf(textsOf(next)).every((piece) => found.has(piece))
  if (!isRead) return null
  const judged = { ...reading, findings: [], isWhole: true }
  return { draft: next, reading: judged, unsupported: [], isTitleFound: true }
}

export const readAlone = async (look: Look): Promise<Judged> => {
  const { read, pruned } = look
  const { built, sources } = read
  const { catalog } = built.input
  // Whether old news is told as new is a question for the readers.
  const checkFlags = look.draft.checkFlags.filter((f) => f.kind !== 'known')
  const draft = { ...look.draft, checkFlags }
  if (!sources) return { draft, reading: SKIPPED, unsupported: [] }
  const ledger = sources.ledger ?? newLedger()
  const places = placesOf(sources.pages, catalog)
  const judge = (now: NewsDraft, seen: SecondReading) => {
    const open = vetoed(openIn(now, built, places, pruned.faultsIn(now)))
    return verdictsOf(now, open, seen, [], true)
  }
  const seen = await readTwice({ ...sources, ledger }, catalog, draft)
  const first = judge(draft, seen)
  if (seen.status !== 'read' || first.reading.status !== 'read') {
    return { draft, ...first }
  }
  const failing = [
    ...first.reading.findings,
    ...first.unsupported,
    ...copiedIn(draft).map((quote) => ({ quote })),
  ].map(({ quote }) => ({ quote, ...seen.answers.get(quote) }))
  const once = [...new Map(failing.map((one) => [one.quote, one])).values()]
  const repaired =
    once.length > 0 &&
    (await repairDraft(draft, once, places, { ledger, names: namesOf(built) }))
  let [last, verdicts] = [draft, first]
  if (repaired) {
    const fresh = piecesOf(textsOf(repaired)).filter(
      (text) => !seen.answers.has(text)
    )
    const again = ledger.left('checker')
      ? await readTwice({ ...sources, ledger }, catalog, repaired, fresh)
      : SKIPPED
    // Whatever got no answer stays unread, and goes.
    const answers = new Map([
      ...seen.answers,
      ...('answers' in again ? again.answers : []),
    ])
    last = repaired
    verdicts = judge(repaired, { ...seen, answers })
  }
  const kept = trimmed(look, last, verdicts)
  if (!kept) return { draft: last, ...verdicts }
  const [was, is] = [last, kept.draft].map((d) => piecesOf(textsOf(d)).length)
  ledger.cut('unsupported', was - is)
  return kept
}
