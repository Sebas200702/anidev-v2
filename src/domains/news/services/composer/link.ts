/**
 * Links a story whose entry the scraper could not choose.
 *
 * @module domains/news/services/composer/link
 */
import {
  newsDraftRepository,
  type StoryRecord,
} from '@news/repositories/news-draft'
import { LINK_MIN_CONFIDENCE } from '@news/utils/news-links'
import { candidateRefs, chooseCandidate } from '@news/utils/story-candidates'
import { mergeFacts } from '@news/utils/story-input'

export interface LinkedStory {
  story: StoryRecord
  /** The entries it could be about, when none was linked. */
  unclear?: string
}

export const linkStory = async (story: StoryRecord): Promise<LinkedStory> => {
  const isLinked = story.links.some(
    (link) => link.isMain && link.confidence >= LINK_MIN_CONFIDENCE - 1e-6
  )
  const refs = isLinked ? [] : candidateRefs(story.signals)
  if (refs.length === 0) return { story }
  const { found, kin } = await newsDraftRepository.readCandidates(refs)
  const choice = chooseCandidate(mergeFacts(story.signals), refs, found, kin)
  if (!choice) return { story }
  if ('unclear' in choice) return { story, unclear: choice.unclear }
  const isStored = await newsDraftRepository.linkMain(story.id, choice.entry)
  // Read again: the draft is judged by the links it was written with.
  const linked = isStored ? await newsDraftRepository.readStory(story.id) : null
  return { story: linked ?? story }
}
