/**
 * The plain draft written without a model: the facts, one after another.
 *
 * @module domains/news/utils/news-template/util
 */
import type { NewsBlock, NewsDraft } from '@news/types'
import type { StoryInput } from '@news/utils/story-input'
import { writtenDate } from '@news/utils/story-input/dates'

const LABELS = {
  announcement: 'new announcement',
  date: 'date announcement',
  trailer: 'new trailer',
  cast: 'cast and staff news',
  music: 'music news',
  interview: 'new interview',
  obituary: 'in memoriam',
  industry: 'industry news',
  other: 'news update',
}

const sentences = ({ dates, cast, staff, trailerId }: StoryInput) => [
  ...(dates.length
    ? [`Dates given: ${dates.map(writtenDate).join('; ')}.`]
    : []),
  ...(cast.length ? [`Cast: ${cast.join('; ')}.`] : []),
  ...(staff.length ? [`Staff: ${staff.join('; ')}.`] : []),
  ...(trailerId ? ['A trailer video has been published.'] : []),
]

/** @returns `null` without a subject or one concrete fact. */
export const templateDraft = (story: StoryInput): NewsDraft | null => {
  const facts = sentences(story)
  const { subject, input, trailerId, conflicts } = story
  if (!subject || facts.length === 0) return null
  const label = LABELS[input.storyType]
  const paragraph = (text: string): NewsBlock => ({ type: 'paragraph', text })
  return {
    title: `${subject.slice(0, 110)}: ${label}`,
    standfirst: `What was reported about ${subject.slice(0, 200)}.`,
    body: [
      paragraph(facts.join(' ').slice(0, 4000)),
      ...(trailerId
        ? [{ type: 'trailer' as const, youtubeId: trailerId }]
        : []),
      paragraph(`Reported by ${input.sources.join(', ')}.`),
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
