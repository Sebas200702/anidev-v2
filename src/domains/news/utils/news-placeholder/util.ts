/**
 * The draft of a story too short for an article: it waits for a person,
 * with its sources. No model wrote it and nothing of a source is copied.
 *
 * @module domains/news/utils/news-placeholder/util
 */
import type { NewsDraft } from '@news/types'
import { templateDraft } from '@news/utils/news-template'
import type { StoryInput } from '@news/utils/story-input'

export const PLACEHOLDER_TEXT = 'Not enough facts to write this article.'

/** One sentence of news and what surrounds it, without asking a model. */
export const briefDraft = (story: StoryInput): NewsDraft =>
  templateDraft(story) ?? placeholderDraft(story)

export const placeholderDraft = ({
  subject,
  sourceNames,
  events,
  conflicts,
}: StoryInput): NewsDraft => ({
  title: `${subject?.slice(0, 100) ?? `Story from ${sourceNames[0] ?? 'a source'}`}: ${
    events[0] === 'business' ? 'studio business news' : 'not enough facts'
  }`,
  standfirst:
    events[0] === 'business'
      ? 'Business news of a studio. A person writes it or discards it.'
      : 'The event could not be read. Write it from the sources or discard it.',
  body: [{ type: 'paragraph', text: PLACEHOLDER_TEXT }],
  composedBy: 'template',
  modelName: null,
  // Disputed values left the facts: both are shown here.
  checkFlags: conflicts.map((text) => ({
    kind: 'source-conflict',
    text,
    block: null,
  })),
})
