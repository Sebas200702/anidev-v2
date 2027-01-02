/**
 * A judged draft for a person, without the sentences a reader did not find and
 * no editor repaired. One that tells the main news stays, with its doubt, and
 * so does all of it when too little would be left.
 *
 * @module domains/news/services/composer/unfound
 */
import { newsBodySchema } from '@news/schemas'
import { pruneBody } from '@news/utils/prune-draft/body'
import { flagsLeft } from '@news/utils/prune-draft/flags'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { namesOfStory } from '@news/utils/source-claims/names'
import type { StoryInput } from '@news/utils/story-input'
import { cutsBetween } from './cut-note'
import type { Ledger } from './ledger'
import { tellsClaim } from './main-news'
import type { Judged } from './read-whole'
import { isTooShort } from './short'
import { textsOf } from './texts'
import { withoutStrays } from './trimmed'

/** @returns The same draft when nothing goes */
export const withoutUnfound = (
  story: StoryInput,
  judged: Judged,
  ledger: Ledger
): Judged => {
  const { draft: was, reading, unsupported } = judged
  if (reading.status !== 'read') return judged
  const [, , ...body] = textsOf(was)
  const pieces = piecesOf(body)
  // The news opens the article when no claim says where it is.
  const main = pieces.find((text) => tellsClaim(story, text)) ?? pieces[0]
  const wrong = new Set(
    reading.findings.flatMap(({ quote }) => (quote === main ? [] : [quote]))
  )
  const left = pruneBody(was.body, wrong, [], namesOfStory(story))
  if (!left.fallen.length || left.fallen.includes(main)) return judged
  const cut = {
    ...was,
    body: newsBodySchema.parse(left.blocks.map(({ block }) => block)),
    checkFlags: flagsLeft({
      draft: was,
      isRetitled: false,
      isEmptied: false,
      blocks: left.blocks,
    }),
  }
  if (left.kept.length < 2 || isTooShort(cut)) return judged
  const draft = withoutStrays(was, cut)
  // What only leaned on one of them was wrong in nothing itself.
  ledger.cut(
    ...cutsBetween(was, draft, 'unsupported').map((one) =>
      one.text && !wrong.has(one.text) ? { ...one, reason: 'orphan' } : one
    )
  )
  const texts = new Set(piecesOf(textsOf(draft)))
  const isLeft = ({ quote }: { quote: string }) => texts.has(quote)
  return {
    ...judged,
    draft,
    unsupported: unsupported.filter(isLeft),
    reading: { ...reading, findings: reading.findings.filter(isLeft) },
    // What the system would hold it for does not change.
    asRead: reading,
  }
}
