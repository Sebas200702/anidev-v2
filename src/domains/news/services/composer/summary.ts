/**
 * The summary a draft gets from code when its own may not stand: verified
 * facts, else a sentence taken up from the body. It never repeats the body.
 *
 * @module domains/news/services/composer/summary
 */
import type { NewsDraft } from '@news/types'
import { repeatsHeadline, wordsOf } from '@news/utils/headline-repeats'
import { templateDraft } from '@news/utils/news-template'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { namesOfStory, standsAlone } from '@news/utils/source-claims/names'
import { sentence, type StoryInput } from '@news/utils/story-input'
import type { Ledger } from './ledger'
import type { Judged } from './read-whole'
import { textsOf } from './texts'
import { isAllFound } from './verdicts'

const runOf = (text: string) => ` ${wordsOf(text).join(' ')} `

/** Whether a sentence of a summary stands in the body word for word. */
export const repeatsBody = (summary: string, body: readonly string[]) =>
  piecesOf([summary]).some((piece) =>
    body.some((said) => runOf(said).includes(runOf(piece)))
  )

/** @returns The news as the verified facts tell it, when the text does not */
export const factSummaries = (
  story: StoryInput,
  title: string,
  body: readonly string[]
): string[] => {
  const plain = templateDraft(story)
  if (!plain) return []
  return [plain.standfirst, sentence(plain.title)].filter(
    (text) =>
      !!text && !repeatsHeadline(text, title) && !repeatsBody(text, body)
  )
}

/** It speaks of the sentence before it. */
const LEANS =
  /^(?:The|This|That|These|Those|It|Its|He|His|She|Her|They|Their)\b/

/** Moves up a sentence that reads by itself, when none needs it below. */
const promoted = (story: StoryInput, draft: NewsDraft): NewsDraft => {
  const known = namesOfStory(story)
  const isMarked = (text: string) =>
    draft.checkFlags.some((flag) => flag.text && text.includes(flag.text))
  const options = draft.body.flatMap((block, at) => {
    const pieces = block.type === 'paragraph' ? piecesOf([block.text]) : []
    if (pieces.length < 2) return []
    return pieces.flatMap((text, from) => {
      const next = pieces[from + 1]
      const isFree =
        standsAlone(text, known) &&
        // The first one tells the news, where it belongs.
        at + from > 0 &&
        (!next || (standsAlone(next, known) && !LEANS.test(next))) &&
        !isMarked(text) &&
        !repeatsHeadline(text, draft.title)
      const rest = pieces.filter((_, index) => index !== from).join(' ')
      return isFree ? [{ at, text, rest }] : []
    })
  })
  // The one that tells the news stays where the news is told.
  const chosen = options.at(-1)
  if (!chosen) return draft
  const body = draft.body.map((block, at) =>
    at === chosen.at && block.type === 'paragraph'
      ? { ...block, text: chosen.rest }
      : block
  )
  return { ...draft, standfirst: chosen.text, body }
}

/**
 * @param isRead - The readers are done: nothing new may be written
 * @returns The same draft when it has a summary, or none can be made
 */
export const withSummary = (
  story: StoryInput,
  draft: NewsDraft,
  isRead: boolean
): NewsDraft => {
  if (draft.composedBy !== 'model' || draft.standfirst.trim()) return draft
  const [, , ...body] = textsOf(draft)
  const [fact] = isRead ? [] : factSummaries(story, draft.title, piecesOf(body))
  return fact ? { ...draft, standfirst: fact } : promoted(story, draft)
}

/**
 * A judged draft without a summary the readers did not find, nor its doubts,
 * whoever will review it.
 */
export const withFoundSummary = (
  story: StoryInput,
  judged: Judged,
  found: ReadonlySet<string>,
  ledger: Ledger
): Judged => {
  const { draft: was, reading } = judged
  const summary = piecesOf([was.standfirst])
  if (summary.every((piece) => found.has(piece))) return judged
  const draft = withSummary(story, { ...was, standfirst: '' }, true)
  const texts = piecesOf(textsOf(draft))
  const isLeft = ({ quote }: { quote: string }) => texts.includes(quote)
  ledger.cut(
    ...summary
      .filter((text) => !texts.includes(text))
      .map((text) => ({ reason: 'unsupported', text }))
  )
  return {
    ...judged,
    draft,
    isChecked: isAllFound(draft, found),
    unsupported: judged.unsupported.filter(isLeft),
    ...(reading.status === 'read' && {
      reading: { ...reading, findings: reading.findings.filter(isLeft) },
    }),
  }
}
