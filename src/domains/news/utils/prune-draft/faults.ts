/**
 * Where a draft of a story read on its pages says more than them.
 * `pages` are its paragraphs, or `null` when the story was not read.
 *
 * @module domains/news/utils/prune-draft/faults
 */
import type { NewsDraft } from '@news/types'
import { meaningFlags } from '@news/utils/news-meaning'
import { templateDraft } from '@news/utils/news-template'
import { unsupported } from '@news/utils/source-claims'
import {
  unsupportedHeading,
  unsupportedProse,
} from '@news/utils/source-claims/eventful'
import { isWrongTime } from '@news/utils/source-claims/relative-time'
import { standsOn } from '@news/utils/source-claims/stands'
import type { StoryInput } from '@news/utils/story-input'
import { PREMISE } from '@news/utils/story-input/premise'
import { piecesOf } from './pieces'
import { sectionsOf } from './sections'

/** The premise our catalog tells: background, never for a headline. */
const premiseOf = ({ input }: StoryInput) =>
  (input?.catalog ?? []).flatMap(({ text }) =>
    text.startsWith(PREMISE) ? [text.slice(text.indexOf(': ') + 2)] : []
  )

/** What no claim backs, the page may still say: then it is no doubt. */
const unsaid = (
  sentences: string[],
  story: StoryInput,
  pages: readonly string[]
) => {
  const titles = [story.work, story.nativeTitle, ...(story.aliases ?? [])]
  const own = titles.filter((title): title is string => !!title)
  return sentences.filter(
    (text) => isWrongTime(text, story) || !standsOn(text, pages, own)
  )
}

const headlineFaults = (
  title: string,
  story: StoryInput,
  pages: readonly string[]
) => {
  const pieces = piecesOf([title])
  const found = [
    ...unsupported(pieces, story, pages),
    ...unsupportedProse(pieces, story, pages, true),
  ]
  return unsaid(found, story, pages)
}

/** @returns The sentences in doubt, the headline's strictly */
export const unsupportedIn = (
  draft: NewsDraft,
  story: StoryInput,
  pages: readonly string[]
): string[] => {
  const { headings, prose } = sectionsOf(draft)
  const [lead = [], ...rest] = prose
  const background = [...pages, ...premiseOf(story)]
  return [
    ...new Set([
      ...headlineFaults(draft.title, story, pages),
      ...unsaid(unsupportedProse(lead, story, pages), story, pages),
      ...rest.flatMap((texts) =>
        unsaid(unsupportedProse(texts, story, pages), story, background)
      ),
      ...unsupportedHeading(headings, story, pages),
    ]),
  ]
}

/** The template headline, when it passes the same checks. */
export const fallbackHeadline = (
  story: StoryInput,
  pages: readonly string[] | null
): string | null => {
  const title = templateDraft(story)?.title
  if (!title || meaningFlags(story, title, 'headline').length) return null
  return pages && headlineFaults(title, story, pages).length ? null : title
}
