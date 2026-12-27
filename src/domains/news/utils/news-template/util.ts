/**
 * The plain draft written without a model: the same lines the writer reads.
 *
 * @module domains/news/utils/news-template/util
 */
import type { NewsBlock, NewsDraft } from '@news/types'
import {
  newsSentence,
  newsValues,
  type StoryInput,
} from '@news/utils/story-input'

/** @returns `null` without the main claim. */
export const templateDraft = (story: StoryInput): NewsDraft | null => {
  const { main, trailerId, conflicts, input } = story
  if (!main.isFound) return null
  const lead = newsSentence(story, newsValues(story))
  const paragraph = (text: string): NewsBlock => ({ type: 'paragraph', text })
  const rest = input.facts.slice(1).map(({ text }) => text)
  return {
    title: lead.replace(/\.$/, '').slice(0, 140),
    standfirst: lead.slice(0, 300),
    body: [
      paragraph([lead, ...rest].join(' ').slice(0, 4000)),
      ...(trailerId
        ? [{ type: 'trailer' as const, youtubeId: trailerId }]
        : []),
      paragraph(`Reported by ${story.sourceNames.join(', ')}.`),
    ],
    composedBy: 'template',
    modelName: null,
    checkFlags: conflicts.map((text) => ({
      kind: 'source-conflict',
      text,
      block: null,
    })),
  }
}
