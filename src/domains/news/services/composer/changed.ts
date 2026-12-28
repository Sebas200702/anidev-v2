/**
 * What the automatic run says of a draft whose sources moved on: a mark, once
 * per change. The text is a person's to change.
 *
 * @module domains/news/services/composer/changed
 */
import {
  newsDraftRepository,
  type StoryRecord,
} from '@news/repositories/news-draft'
import { deceasedDoubts } from '@news/utils/news-doubts'
import { isSameFacts } from '@news/utils/facts-mark'
import { mergeFacts } from '@news/utils/story-input'
import { markOf } from './mark'

export const noteNewFacts = async (story: StoryRecord): Promise<void> => {
  const { article, signals } = story
  if (article?.status !== 'draft' || !article.mark) return
  if (article.mark.detail === story.facts) return
  const mark = markOf(story)
  // A new way of writing is no change of the facts: nobody is warned.
  await newsDraftRepository.markFacts(
    article.id,
    mark,
    !isSameFacts(mark.kind, article.mark.kind),
    deceasedDoubts(mergeFacts(signals).deceased)
  )
}
