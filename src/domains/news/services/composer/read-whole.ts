/**
 * Two readers read all of an article. When it stands without what fails, no
 * other request is made: an article the system may publish goes without it, and
 * a person finds it marked. Else what fails is repaired once and read again.
 *
 * @module domains/news/services/composer/read-whole
 */
import type { NewsDraft } from '@news/types'
import type { Heard } from '@news/utils/evidence'
import type { Reading, Unsupported } from '@news/utils/news-doubts'
import type { pruneStory } from '@news/utils/prune-draft'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { cutsBetween } from './cut-note'
import { failingIn } from './failing'
import { newLedger } from './ledger'
import { namesOf } from './names'
import { openIn, vetoed } from './open'
import { placesOf } from './places'
import type { SecondReading } from './reading'
import { repairDraft } from './repair'
import type { ReadStory } from './sources'
import { textsOf } from './texts'
import { withFoundSummary, withReadSummary } from './summary-read'
import { trimmed } from './trimmed'
import { withoutUnfound } from './unfound'
import { readTwice } from './two-readers'
import { isAllFound, verdictsOf } from './verdicts'

export interface Judged {
  draft: NewsDraft
  reading: Reading
  unsupported: Unsupported[]
  isTitleFound?: boolean
  /** Both readers support every sentence. */
  isChecked?: boolean
  /** With the findings on sentences that went: the system would hold it. */
  asRead?: Reading
  /** What each reader answered, for the history. */
  heard?: Heard[]
}

export interface Look {
  read: ReadStory
  draft: NewsDraft
  pruned: ReturnType<typeof pruneStory>
  /** The system may publish it: the switch is on and nobody asked for it. */
  mayPublish: boolean
  /** It waits for a person whatever they say: nobody is asked. */
  isHeld?: boolean
}

const SKIPPED: Reading = { status: 'skipped' }

const judged = async (look: Look, heard: Heard[]): Promise<Judged> => {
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
  const asked = { ...sources, ledger, heard }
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
  const seen: SecondReading = look.isHeld
    ? { status: 'failed' }
    : await readTwice(asked, catalog, draft)
  const first = judge(draft, seen)
  if (seen.status !== 'read' || first.reading.status !== 'read') {
    return first.whole
  }
  const settled = ({ whole, found }: typeof first) =>
    withFoundSummary(
      built,
      // The system holds its own whole; a person gets it without them.
      mayPublish ? whole : withoutUnfound(built, whole, ledger),
      found,
      ledger
    )
  /** What is left of it to publish, or all of it, marked. */
  const ending = (now: NewsDraft, verdicts: typeof first): Judged | null => {
    const kept = trimmed(look, now, verdicts)
    if (!kept) return null
    if (!mayPublish) return settled(verdicts)
    const ended = withReadSummary(built, kept)
    ledger.cut(...cutsBetween(now, ended.draft, 'unsupported'))
    return { ...ended, isChecked: !ended.unsupported.length }
  }
  const failing = failingIn(draft, first, mayPublish).map((one) => ({
    ...one,
    ...seen.answers.get(one.quote),
  }))
  const isWhole = !failing.length && !mayPublish
  const enough = isWhole ? first.whole : ending(draft, first)
  if (enough) return enough
  // A copy that stayed holds it for a person whatever a repair does, and a
  // second author already had the requests of one.
  const authors = ledger.steps.filter(({ step }) => step === 'author').length
  if (authors > 1 || failing.some(({ isCopied }) => isCopied)) {
    return settled(first)
  }
  const repaired = await repairDraft(draft, failing, places, {
    ledger,
    story: built,
    names: namesOf(built),
  })
  if (!repaired) return settled(first)
  const texts = piecesOf(textsOf(repaired))
  const isNew = (text: string) => !seen.answers.has(text)
  // Those nobody could settle are asked in the same request.
  const open = texts.filter(
    (text) => isNew(text) || seen.answers.get(text)?.verdict === 'unclear'
  )
  const again = ledger.left('checker')
    ? await readTwice(asked, catalog, repaired, open)
    : SKIPPED
  // Nobody read the repair: the next round reads it all as it is stored.
  if (!mayPublish && texts.some(isNew) && again.status !== 'read') {
    return judge(repaired, { status: 'failed' }).whole
  }
  // Whatever got no answer stays unread, and goes.
  const answers = new Map([
    ...seen.answers,
    ...('answers' in again ? again.answers : []),
  ])
  const last = judge(repaired, { ...seen, answers })
  return ending(repaired, last) ?? settled(last)
}

export const readWhole = async (look: Look): Promise<Judged> => {
  const heard: Heard[] = []
  return { ...(await judged(look, heard)), heard }
}
