/**
 * The plain draft written without a model: the event, then the other facts,
 * each date with what it dates.
 *
 * @module domains/news/utils/news-template/util
 */
import type { NewsBlock, NewsDraft } from '@news/types'
import {
  dateSentence,
  eventSentence,
  hasKeyFact,
  type NewsEvent,
  songSentence,
  type StoryInput,
} from '@news/utils/story-input'

const LABELS: Record<NewsEvent, string> = {
  death: 'in memoriam',
  'new-season': 'new season announced',
  'new-title': 'new title revealed',
  'new-anime': 'new anime announced',
  film: 'new film announced',
  'new-manga': 'new manga or novel',
  ending: 'the ending',
  delay: 'delay',
  premiere: 'premiere date',
  stream: 'streaming news',
  trailer: 'trailer',
  music: 'music news',
  cast: 'cast news',
  staff: 'staff news',
  license: 'licence news',
  business: 'studio business news',
}

const sentences = (story: StoryInput, lead: string) => [
  lead,
  ...(story.eventName ? [`New title: ${story.eventName}.`] : []),
  ...(story.announcedBy ? [`Announced by ${story.announcedBy}.`] : []),
  ...(story.licensor ? [`Licensed by ${story.licensor}.`] : []),
  ...(story.studio ? [`Studio: ${story.studio}.`] : []),
  ...story.streaming.map(
    ({ service, region }) =>
      `Streaming on ${service}${region ? ` (${region})` : ''}.`
  ),
  ...story.dates.map(dateSentence),
  ...story.songs.map(songSentence),
  ...(story.cast.length ? [`Cast: ${story.cast.join('; ')}.`] : []),
  ...(story.staff.length ? [`Staff: ${story.staff.join('; ')}.`] : []),
  ...(story.trailerId ? ['A trailer video has been published.'] : []),
]

/** @returns `null` without the key fact. */
export const templateDraft = (story: StoryInput): NewsDraft | null => {
  const { events, work, season, subject, trailerId, conflicts } = story
  if (!subject || !work || !hasKeyFact(story)) return null
  const lead = eventSentence(events[0], work, season)
  const paragraph = (text: string): NewsBlock => ({ type: 'paragraph', text })
  return {
    title: `${work.slice(0, 110)}: ${LABELS[events[0]]}`,
    standfirst: lead.slice(0, 300),
    body: [
      paragraph(sentences(story, lead).join(' ').slice(0, 4000)),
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
