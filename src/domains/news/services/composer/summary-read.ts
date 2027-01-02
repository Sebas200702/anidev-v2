/**
 * The summary of a draft its readers are done with. Nothing unread is stored as
 * read: a sentence of the verified facts put in now carries its doubt.
 *
 * @module domains/news/services/composer/summary-read
 */
import { piecesOf } from '@news/utils/prune-draft/pieces'
import type { StoryInput } from '@news/utils/story-input'
import type { Ledger } from './ledger'
import { tellsClaim } from './main-news'
import type { Judged } from './read-whole'
import { factSummaries, withSummary } from './summary'
import { textsOf } from './texts'
import { isAllFound } from './verdicts'

/** A read sentence first; else the facts, `unread`; else it stays empty. */
export const withReadSummary = (story: StoryInput, judged: Judged): Judged => {
  const draft = withSummary(story, judged.draft, 'read')
  if (draft.standfirst.trim() || draft.composedBy !== 'model') {
    return { ...judged, draft }
  }
  // Without a confirmed claim the facts are only what the labels say.
  const [, , ...body] = textsOf(draft)
  const [fact] = story.main.isConfirmed
    ? factSummaries(story, draft.title, piecesOf(body))
    : []
  if (!fact) return { ...judged, draft }
  return {
    ...judged,
    draft: { ...draft, standfirst: fact },
    unsupported: [...judged.unsupported, { quote: fact, kind: 'unread' }],
  }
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
  const sound = summary.filter((piece) => found.has(piece)).join(' ')
  const standfirst = tellsClaim(story, sound) ? sound : ''
  const next = withReadSummary(story, {
    ...judged,
    draft: { ...was, standfirst },
  })
  const { draft } = next
  const texts = piecesOf(textsOf(draft))
  const isLeft = ({ quote }: { quote: string }) => texts.includes(quote)
  ledger.cut(
    ...summary
      .filter((text) => !texts.includes(text))
      .map((text) => ({ reason: 'unsupported', text }))
  )
  return {
    ...next,
    isChecked: isAllFound(draft, found),
    unsupported: next.unsupported.filter(isLeft),
    ...(reading.status === 'read' && {
      reading: { ...reading, findings: reading.findings.filter(isLeft) },
    }),
  }
}
