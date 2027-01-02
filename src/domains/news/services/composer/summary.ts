/**
 * The summary a draft gets from code when its own may not stand: verified
 * facts, else a sentence taken up from the body. It never repeats the body.
 *
 * @module domains/news/services/composer/summary
 */
import type { NewsDraft } from '@news/types'
import { repeatsHeadline, wordsOf } from '@news/utils/headline-repeats'
import { allPartsIn, isNameless } from '@news/utils/news-meaning/parts'
import { seasonsIn } from '@news/utils/news-meaning/seasons'
import { templateDraft } from '@news/utils/news-template'
import { piecesOf } from '@news/utils/prune-draft/pieces'
import { namesOfStory, standsAlone } from '@news/utils/source-claims/names'
import { sentence, type StoryInput } from '@news/utils/story-input'
import { tellsNews } from './main-news'
import { textsOf } from './texts'

const runOf = (text: string) => ` ${wordsOf(text).join(' ')} `

/** Whether a sentence of a summary stands in the body word for word. */
export const repeatsBody = (summary: string, body: readonly string[]) =>
  piecesOf([summary]).some((piece) =>
    body.some((said) => runOf(said).includes(runOf(piece)))
  )

const QUOTED = /"[^"]*"/g

/** It names no work, two seasons, or one part twice. */
const isGarbled = ({ work }: StoryInput, text: string) => {
  const own = text.replace(QUOTED, '')
  const parts = allPartsIn(own)
  return (
    !work ||
    isNameless(work) ||
    seasonsIn(own).length > 1 ||
    new Set(parts).size < parts.length
  )
}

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
      !!text &&
      !isGarbled(story, text) &&
      tellsNews(story, text) &&
      !repeatsHeadline(text, title) &&
      !repeatsBody(text, body)
  )
}

/** It speaks of the sentence before it. */
const LEANS =
  /^(?:The|This|That|These|Those|It|Its|He|His|She|Her|They|Their)\b/

/** Moves up one that tells the news by itself, when none needs it below. */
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
        tellsNews(story, text) &&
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
 * `unread`: the readers come after. `labels`: so they do, but the facts are of
 * the labels alone. `read`: they are done, and only what they read may stand.
 */
export type SummaryStage = 'unread' | 'labels' | 'read'

/** @returns The same draft when it has a summary, or none can be made */
export const withSummary = (
  story: StoryInput,
  draft: NewsDraft,
  stage: SummaryStage
): NewsDraft => {
  if (draft.composedBy !== 'model' || draft.standfirst.trim()) return draft
  const [, , ...body] = textsOf(draft)
  const [fact] =
    stage === 'unread' ? factSummaries(story, draft.title, piecesOf(body)) : []
  return fact ? { ...draft, standfirst: fact } : promoted(story, draft)
}
