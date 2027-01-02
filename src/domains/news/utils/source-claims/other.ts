/**
 * Whether a sentence gives the news what its page tells of something else: of
 * another episode, or of another part of the season. Pure.
 *
 * @module domains/news/utils/source-claims/other
 */
import type { StoryInput } from '@news/utils/story-input'
import type { Place } from '@news/utils/support'
import { episodeReader, OTHER_EPISODE } from './episode-article'
import { OTHER_PART, partReader } from './part-article'

/** @returns Why the sentence may not stand, or `null` */
export const otherReader = (story: StoryInput, places: readonly Place[]) => {
  const isOfEpisode = episodeReader(story, places)
  const isOfPart = partReader(places)
  return (sentence: string): string | null => {
    if (isOfEpisode(sentence)) return OTHER_EPISODE
    return isOfPart(sentence) ? OTHER_PART : null
  }
}
