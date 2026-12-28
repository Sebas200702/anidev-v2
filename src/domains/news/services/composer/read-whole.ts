/**
 * Two readers read all of an article, and what fails is repaired once and read
 * again. What fails then stays, marked; only an article the system may publish
 * goes without it.
 *
 * @module domains/news/services/composer/read-whole
 */
import type { NewsDraft } from '@news/types'
import type { Reading, Unsupported } from '@news/utils/news-doubts'
import type { pruneStory } from '@news/utils/prune-draft'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { cutsBetween } from './cut-note'
import { newLedger } from './ledger'
import { namesOf } from './names'
import { openIn, vetoed } from './open'
import { placesOf } from './places'
import type { SecondReading } from './reading'
import { repairDraft } from './repair'
import type { ReadStory } from './sources'
import { textsOf } from './texts'
import { readTwice } from './two-readers'
import { isAllFound, type Verdicts, verdictsOf } from './verdicts'

export interface Judged {
  draft: NewsDraft
  reading: Reading
  unsupported: Unsupported[]
  isTitleFound?: boolean
  /** Both readers support every sentence. */
  isChecked?: boolean
}

export interface Look {
  read: ReadStory
  draft: NewsDraft
  pruned: ReturnType<typeof pruneStory>
  /** The system may publish it: the switch is on and nobody asked for it. */
  mayPublish: boolean
}

/** Pages with this much to tell deserve more than a note. */
const FULL_PAGES = 150
const MIN_WORDS = 120
const SKIPPED: Reading = { status: 'skipped' }

const wordsIn = (texts: string[]) =>
  texts.join(' ').split(/\s+/).filter(Boolean).length

/** Flags that name a whole sentence, which no reader settles. */
const WHOLE = new Set(['copied', 'time', 'speech', 'leans', 'filler'])
const markedIn = ({ checkFlags }: NewsDraft) =>
  checkFlags.flatMap(({ kind, text }) => (WHOLE.has(kind) ? [text] : []))

/** @returns The draft without what is still wrong, if it is an article yet */
const trimmed = (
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

export const readWhole = async (look: Look): Promise<Judged> => {
  const { read, pruned, mayPublish } = look
  const { built, sources } = read
  const { catalog } = built.input
  // Whether old news is told as new is a question for the readers.
  const checkFlags = look.draft.checkFlags.filter(
    ({ kind }) => !mayPublish || kind !== 'known'
  )
  const draft = { ...look.draft, checkFlags }
  if (!sources) return { draft, reading: SKIPPED, unsupported: [] }
  const ledger = sources.ledger ?? newLedger()
  const places = placesOf(sources.pages, catalog)
  const judge = (now: NewsDraft, seen: SecondReading) => {
    const open = vetoed(openIn(now, built, places, pruned.faultsIn(now)))
    const verdicts = verdictsOf(now, open, seen)
    const { found, reading, unsupported } = verdicts
    const whole: Judged = {
      draft: { ...now, checkFlags: verdicts.checkFlags },
      reading,
      unsupported,
      isChecked: isAllFound(now, found),
      isTitleFound: piecesOf([now.title]).every(
        (part) => found.has(part) || !open.sentences.has(part)
      ),
    }
    return { ...verdicts, whole }
  }
  const seen = await readTwice({ ...sources, ledger }, catalog, draft)
  const first = judge(draft, seen)
  if (seen.status !== 'read' || first.reading.status !== 'read') {
    return first.whole
  }
  const failing = [
    ...first.reading.findings,
    // Found with a detail is right as it is, unless it is to publish itself.
    ...first.unsupported.filter(
      ({ kind }) => mayPublish || !kind?.startsWith('found-')
    ),
    ...markedIn(draft).map((quote) => ({ quote })),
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
    // Nobody read the repair: the next round reads it all as it is stored.
    if (!mayPublish && fresh.length && again.status !== 'read') {
      return judge(repaired, { status: 'failed' }).whole
    }
    // Whatever got no answer stays unread, and goes.
    const answers = new Map([
      ...seen.answers,
      ...('answers' in again ? again.answers : []),
    ])
    last = repaired
    verdicts = judge(repaired, { ...seen, answers })
  }
  const kept = mayPublish && trimmed(look, last, verdicts)
  if (!kept) return verdicts.whole
  ledger.cut(...cutsBetween(last, kept.draft, 'unsupported'))
  return { ...kept, isChecked: true }
}
