/**
 * The plain draft written without a model: normal sentences, each from a fact
 * the sources give. What cannot be told as one is left out.
 *
 * @module domains/news/utils/news-template/util
 */
import type { NewsBlock, NewsDraft } from '@news/types'
import { repeatsHeadline } from '@news/utils/headline-repeats'
import {
  aboutLines,
  includes,
  knownPeople,
  lengthLines,
  newsHeadline,
  newsSentence,
  newsValues,
  openPeople,
  sentence,
  type StoryInput,
  tellNew,
} from '@news/utils/story-input'

const MAX_TITLE = 140
const MAX_STANDFIRST = 300
/** Facts of the work beside the news. */
const MAX_ABOUT = 4

/** Cut between words, never inside a name. */
const short = (text: string, max: number) =>
  text.length <= max
    ? text
    : `${text.slice(0, max - 1).replace(/[\s,]+\S*$/, '')}…`

/** For a draft with nothing else: what the page gives of the work. */
const openLines = (story: StoryInput): string[] => {
  // Of a spin-off's page, it may be the first work's.
  if (story.relation === 'spin-off' && !story.eventName) return []
  const people = openPeople(story)
  const dates = story.claims.filter(
    (claim) =>
      claim.kind === 'date' &&
      claim.novelty === 'unknown' &&
      claim.date.role !== 'release'
  )
  return [
    ...tellNew(story.work ?? '', dates),
    ...(people.length ? [includes(people)] : []),
  ]
}

/** What follows the headline; the summary is never one of the others. */
const partsOf = (story: StoryInput, title: string) => {
  const { claims, announcedBy, work, events } = story
  const values = newsValues(story)
  const others = claims.filter(
    (claim) => claim.novelty === 'new' && !values.includes(claim)
  )
  const known = knownPeople(story)
  const isPrint = events[0] === 'new-manga'
  const news = newsSentence(story, values)
  const isNew = [
    ...(repeatsHeadline(news, title) ? [] : [news]),
    ...tellNew(work ?? '', others).map(sentence),
  ]
  const summary = isNew.find((text) => text.length <= MAX_STANDFIRST) ?? ''
  const rest = [
    ...isNew.filter((text) => text !== summary),
    ...(announcedBy ? [`${announcedBy} made the announcement`] : []),
    ...lengthLines(story),
    ...(story.deadRole
      ? [
          `${work} was ${/^[aeiou]/.test(story.deadRole) ? 'an' : 'a'} ${story.deadRole}`,
        ]
      : []),
    ...aboutLines(story).slice(0, isPrint ? undefined : MAX_ABOUT),
    ...(known.length
      ? [includes(known).replace(/^the/, 'the already known')]
      : []),
  ]
  const isBare = !summary && rest.length === 0
  const text = (isBare ? openLines(story) : rest).map(sentence).join(' ')
  return { summary, text }
}

/** @returns `null` without the main claim. */
export const templateDraft = (story: StoryInput): NewsDraft | null => {
  const { main, trailerId, conflicts } = story
  if (!main.isFound) return null
  const paragraph = (text: string): NewsBlock => ({ type: 'paragraph', text })
  const title = short(newsHeadline(story, newsValues(story)), MAX_TITLE)
  const { summary, text } = partsOf(story, title)
  return {
    title,
    standfirst: summary,
    body: [
      ...(text ? [paragraph(short(text, 4000))] : []),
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
