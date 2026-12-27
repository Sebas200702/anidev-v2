/**
 * Sentences of a draft that rest on no claim quoted from a page. Every value
 * of a story read on its pages was found there by code; a sentence that names
 * none of them could come from anywhere.
 *
 * @module domains/news/utils/source-claims/supported
 */
import type { Claim, StoryInput } from '@news/utils/story-input'
import { writtenDate } from '@news/utils/story-input/dates'
import { holds } from './words'

type Told = Pick<
  StoryInput,
  'claims' | 'events' | 'work' | 'subject' | 'eventName' | 'licensor'
>

const termsOf = (claim: Claim): string[] => {
  if (claim.kind === 'date') return [writtenDate(claim.date.value)]
  if (claim.kind === 'song') return [claim.song.song, claim.song.artist]
  if (claim.kind === 'stream') return [claim.service]
  if (claim.kind === 'trailer') return []
  return [claim.text.split(': ').at(-1) as string]
}

/** News of these is a value; of the others, the work itself. */
const OF_VALUES = ['cast', 'staff', 'music', 'premiere', 'stream', 'license']

export const unsupported = (sentences: string[], story: Told): string[] => {
  const isOfWork = !OF_VALUES.includes(story.events[0])
  const terms = [
    ...story.claims.flatMap(termsOf),
    story.eventName,
    story.licensor,
    ...(isOfWork ? [story.work, story.subject] : []),
  ].filter((term): term is string => !!term)
  return sentences.filter((text) => !terms.some((term) => holds(text, term)))
}
