/**
 * What a model's title must do: be short and name its work. A death is named
 * by who died, so no work is asked of it, and code never retitles it. Never
 * applied to a title a person wrote.
 *
 * @module domains/news/services/composer/headline
 */
import type { NewsDraft } from '@news/types'
import { templateDraft } from '@news/utils/news-template'
import type { StoryInput } from '@news/utils/story-input'
import { namesWork } from './headline-names'
import type { Problem } from './problems'

const MAX_LENGTH = 100

const isDeath = ({ events, input }: StoryInput) =>
  !!events?.includes('death') || input?.storyType === 'obituary'

const isLong = (title: string) => title.length > MAX_LENGTH

const isNameless = (story: StoryInput, title: string) =>
  !isDeath(story) && !namesWork(story, title)

/** @returns Why the title may not stand, as the editor is told, or `null` */
export const headlineProblem = (
  story: StoryInput,
  title: string
): Problem | null => {
  const reasons: string[] = []
  const facts: string[] = []
  if (isLong(title)) {
    reasons.push(`the title is too long: at most ${MAX_LENGTH} characters`)
  }
  if (isNameless(story, title)) {
    reasons.push(
      `the title never says which work: name the work, "${story.work}"`
    )
    facts.push(`The work is ${story.work}`)
  }
  // Shortening or naming turns the sentence around.
  return reasons.length ? { reasons, facts, held: [], mayRewrite: true } : null
}

/**
 * Only a problem the title did not have refuses its rewrite: a corrected fact
 * is worth more than a title that stays as long as it was.
 */
export const addsHeadlineProblem = (
  story: StoryInput,
  from: string,
  to: string
): boolean =>
  (isLong(to) && !isLong(from)) ||
  (isNameless(story, to) && !isNameless(story, from))

/** The plain title of code, for a model's that fails and only if it passes. */
export const withFittingTitle = (
  story: StoryInput,
  draft: NewsDraft
): NewsDraft => {
  const isKept = draft.composedBy !== 'model' || isDeath(story)
  if (isKept || !headlineProblem(story, draft.title)) return draft
  const title = templateDraft(story)?.title
  if (!title || headlineProblem(story, title)) return draft
  // The flags of a text that went speak of nothing.
  const checkFlags = draft.checkFlags.filter(
    ({ block }) => block !== 'headline'
  )
  return { ...draft, title, checkFlags }
}
