/**
 * The summary of a draft its readers are done with. Nothing unread is stored as
 * read: a sentence of the verified facts put in now carries its doubt.
 *
 * @module domains/news/services/composer/summary-read
 */
import { partsIn } from '@news/utils/news-meaning/parts'
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import type { StoryInput } from '@news/utils/story-input'
import type { Ledger } from './ledger'
import { tellsClaim, tellsNews } from './main-news'
import type { Judged } from './read-whole'
import { factSummaries, withSummary } from './summary'
import { textsOf } from './texts'
import { isAllFound } from './verdicts'

const STARTS = /\b(?:debut|premier|air|start|begin|open|launch)\w*/i
const DATED =
  /\b(?:january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|fall|winter)\b|\d+/gi

/**
 * A sentence both readers found gives the same work the same season, part and
 * date: the facts then say no more than what was read.
 */
const isBorneOut = (
  story: StoryInput,
  fact: string,
  read: readonly string[]
): boolean => {
  const saidIn = (text: string) => [
    ...(text.match(DATED) ?? []).map((word) => word.toLowerCase()),
    ...seasonsIn(text).map(({ season }) => `season ${season}`),
    ...partsIn(text).map((part) => `part ${part}`),
  ]
  return (
    STARTS.test(fact) &&
    read.some((text) => {
      const said = new Set(saidIn(text))
      return (
        tellsNews(story, text) &&
        STARTS.test(text) &&
        saidIn(fact).every((one) => said.has(one))
      )
    })
  )
}

/** A read sentence first; else the facts, `unread`; else it stays empty. */
export const withReadSummary = (
  story: StoryInput,
  judged: Judged,
  found: ReadonlySet<string> = new Set()
): Judged => {
  const draft = withSummary(story, judged.draft, 'read')
  if (draft.standfirst.trim() || draft.composedBy !== 'model') {
    return { ...judged, draft }
  }
  // Without a confirmed claim the facts are only what the labels say, unless
  // the readers found as much in the body.
  const [, , ...body] = textsOf(draft)
  const pieces = piecesOf(body)
  const read = pieces.filter((text) => found.has(text))
  const fact = factSummaries(story, draft.title, pieces).find(
    (text) => story.main.isConfirmed || isBorneOut(story, text, read)
  )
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
  const next = withReadSummary(
    story,
    { ...judged, draft: { ...was, standfirst } },
    found
  )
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
