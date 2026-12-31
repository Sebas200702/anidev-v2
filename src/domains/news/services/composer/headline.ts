/**
 * What a model's title must do: be short and name its work. Never applied to a
 * title a person wrote.
 *
 * @module domains/news/services/composer/headline
 */
import type { NewsDraft } from '@news/types'
import { repeatsHeadline } from '@news/utils/headline-repeats'
import { templateDraft } from '@news/utils/news-template'
import type { StoryInput } from '@news/utils/story-input'
import { namelessIn } from './nameless'
import type { Problem } from './problems'

const MAX_LENGTH = 100

/** Any name of the work or of its event is enough. */
const isNameless = (story: StoryInput, title: string) => {
  const { aliases = [], entryTitles = [], eventName } = story
  const others = [...aliases, ...entryTitles, ...(eventName ? [eventName] : [])]
  return !!namelessIn({ ...story, aliases: others }, title)
}

/** @returns Why the title may not stand, as the editor is told, or `null` */
export const headlineProblem = (
  story: StoryInput,
  title: string
): Problem | null => {
  const reasons: string[] = []
  const facts: string[] = []
  if (title.length > MAX_LENGTH) {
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

/** The plain title of code, for a model's that fails and only if it passes. */
export const withFittingTitle = (
  story: StoryInput,
  draft: NewsDraft
): NewsDraft => {
  const isModel = draft.composedBy === 'model'
  if (!isModel || !headlineProblem(story, draft.title)) return draft
  const title = templateDraft(story)?.title
  if (!title || headlineProblem(story, title)) return draft
  const isRepeat = repeatsHeadline(draft.standfirst, title)
  // The flags of a text that went speak of nothing.
  const gone = new Set(['headline', ...(isRepeat ? ['standfirst'] : [])])
  return {
    ...draft,
    title,
    standfirst: isRepeat ? '' : draft.standfirst,
    checkFlags: draft.checkFlags.filter(
      ({ block }) => !gone.has(String(block))
    ),
  }
}
