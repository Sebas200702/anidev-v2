/**
 * The draft of a story whose event could not be read: it waits for a person,
 * with its sources. No model wrote it and nothing of a source is copied.
 *
 * @module domains/news/utils/news-placeholder/util
 */
import type { NewsDraft } from '@news/types'
import type { StoryInput } from '@news/utils/story-input'

export const PLACEHOLDER_TEXT = 'Not enough facts to write this article.'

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
