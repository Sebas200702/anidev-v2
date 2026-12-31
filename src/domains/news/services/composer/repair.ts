/**
 * The sentences that failed at the gate, repaired once by the editor from what
 * the page says. A repaired one is read again like any other.
 *
 * @module domains/news/services/composer/repair
 */
import { editSentences } from '@ai/agents/news-editor'
import { addsDate } from '@news/utils/added-dates'
import { slipIn } from '@news/utils/fact-slips'
import { copiedHeadline, plainHeadline } from '@news/utils/headline-copied'
import type { NewsBlock, NewsDraft } from '@news/types'
import type { StoryInput } from '@news/utils/story-input'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { isFaithful } from '@news/utils/reworded'
import { copiesSource, episodeReader } from '@news/utils/source-claims'
import { wordsOf } from '@news/utils/source-claims/words'
import { type Place, withYears } from '@news/utils/support'
import { noteEdit } from './edit-note'
import { addsHeadlineProblem } from './headline'
import type { Ledger } from './ledger'
import { COPIED } from './problems'

/** Of one request, and of the lines each sentence is given. */
const MAX_SENTENCES = 20
const MAX_FACTS = 10

const WHY =
  'the page says otherwise, says less, only plans it, or it is not clear: say only what its facts say, or return ""'

export interface Failing {
  quote: string
  /** The paragraphs a reader ties it to. */
  places?: readonly string[]
  /** Its words that no paragraph says. */
  missing?: string
  /** What code marked it for. */
  reason?: string
  /** The readers do not support it either; without it, as before. */
  isWrong?: boolean
}

const reasonsOf = ({ missing, reason, isWrong = true }: Failing) => [
  ...(reason ? [reason] : []),
  ...(isWrong || !reason
    ? [missing ? `${WHY}. Look at "${missing.slice(0, 50)}"` : WHY]
    : []),
]

const factsFor = ({ quote, places = [] }: Failing, given: readonly Place[]) => {
  const said = new Set(wordsOf(quote))
  const shared = (text: string) =>
    wordsOf(text).filter((word) => said.has(word)).length
  const cited = given.filter(({ id }) => places.includes(id))
  const [nearest] = [...given].sort((a, b) => shared(b.text) - shared(a.text))
  const from = cited.length ? cited : [nearest].filter(Boolean)
  const lines = piecesOf(from.map(({ text }) => text))
  const best = [...lines].sort((a, b) => shared(b) - shared(a))
  const kept = new Set(best.slice(0, MAX_FACTS))
  // In the order of the page: one line explains the next.
  return lines.filter((l) => kept.has(l)).map((line) => line.slice(0, 200))
}

const reworded = (text: string, fixed: ReadonlyMap<string, string>) =>
  piecesOf([text])
    .map((piece) => fixed.get(piece) ?? piece)
    .join(' ')

const inBlock = (block: NewsBlock, fixed: ReadonlyMap<string, string>) =>
  block.type === 'paragraph' &&
  piecesOf([block.text]).some((piece) => fixed.has(piece))
    ? { ...block, text: reworded(block.text, fixed) }
    : block

/** @returns The draft with its fixes, or `null` when there is none */
export const repairDraft = async (
  draft: NewsDraft,
  failing: readonly Failing[],
  places: readonly Place[],
  {
    ledger,
    story,
    names,
  }: { ledger: Ledger; story: StoryInput; names: string[] }
): Promise<NewsDraft | null> => {
  const asked = failing.slice(0, MAX_SENTENCES).map((one) => ({
    sentence: one.quote.slice(0, 600),
    reasons: reasonsOf(one),
    facts: factsFor(one, places),
  }))
  if (!ledger.decide('editor', { marked: asked.length })) return null
  const result = await editSentences(asked, {
    isRetry: failing.some(({ reason }) => reason?.startsWith(COPIED)),
    maxAttempts: ledger.left('editor'),
  })
  const texts = places.map(({ text }) => text)
  const dated = places.map(({ text, date }) => withYears(text, date))
  const isOfOther = episodeReader(story, places)
  const given = result.ok ? result.output.sentences : []
  const fixed = new Map<string, string>()
  // Out of step, nothing tells which answers which.
  if (given.length === asked.length) {
    for (const [at, { sentence, facts }] of asked.entries()) {
      const isTitle = failing[at].quote === draft.title
      const to = isTitle ? plainHeadline(given[at], names) : given[at]
      const isKept =
        !!to &&
        to !== sentence &&
        isFaithful(sentence, to, { facts, mayRewrite: true }) &&
        !addsDate(sentence, to, dated) &&
        !slipIn(to, dated) &&
        !isOfOther(to) &&
        !(isTitle && copiedHeadline(to, texts, names)) &&
        !(isTitle && addsHeadlineProblem(story, sentence, to)) &&
        !copiesSource([to], texts, names)
      if (isKept) fixed.set(failing[at].quote, to)
    }
  }
  noteEdit(ledger, result, fixed.size)
  if (!fixed.size) return null
  const { title, standfirst, body, checkFlags } = draft
  // A flag on words of a sentence that is no more goes with it.
  const isGone = (text: string) =>
    !!text && [...fixed.keys()].some((from) => from.includes(text))
  return {
    ...draft,
    title: fixed.get(title) ?? title,
    standfirst: reworded(standfirst, fixed),
    body: body.map((block) => inBlock(block, fixed)),
    checkFlags: checkFlags.filter(({ text }) => !isGone(text)),
  }
}
