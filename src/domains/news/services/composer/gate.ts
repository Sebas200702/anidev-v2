/**
 * Adds the artwork to a draft, reads it again and builds what decides, inside
 * the storing transaction, whether it publishes itself.
 *
 * @module domains/news/services/composer/gate
 */
import { env } from '@config/env'
import type { Evidence, StoryRecord } from '@news/repositories/news-draft'
import { litArtwork } from '@news/services/lit-artwork'
import { newsArtworkService } from '@news/services/news-artwork'
import type { NewsDraft } from '@news/types'
import { headlineDoubts } from '@news/utils/headline-support'
import { isForPeople, newsDoubts, type Reading } from '@news/utils/news-doubts'
import { LINK_MIN_CONFIDENCE } from '@news/utils/news-links'
import { pickArtwork } from '@news/utils/pick-artwork'
import { NEWS_LANGUAGE, type StoryInput } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'
import { readAgain } from './reading'

const artworkOf = async (story: StoryRecord) => {
  // `real` columns arrive rounded, hence the margin.
  const main = story.links.find(
    (link) => link.isMain && link.confidence >= LINK_MIN_CONFIDENCE - 1e-6
  )
  try {
    const images = main ? await newsArtworkService.options(main) : []
    return { blocks: pickArtwork(await litArtwork(images)), hasFailed: false }
  } catch (error) {
    logger.warn({ err: error, storyId: story.id }, 'News artwork not read')
    return { blocks: [], hasFailed: true }
  }
}

export const prepare = async (
  story: StoryRecord,
  built: StoryInput,
  written: NewsDraft,
  /** `false` for a rewrite an editor asked for: it never publishes. */
  canPublish: boolean
) => {
  const art = await artworkOf(story)
  const draft = { ...written, body: [...written.body, ...art.blocks] }
  const isDue = draft.composedBy === 'model' && !isForPeople(story.type)
  const reading: Reading = isDue
    ? await readAgain(built.input, draft)
    : { status: 'skipped' }
  const headlineOnly = headlineDoubts(built, draft)
  const decide = (seen: Evidence) =>
    newsDoubts({
      ...seen,
      draft,
      type: story.type,
      language: NEWS_LANGUAGE,
      reading,
      headlineOnly,
      hasFailed: art.hasFailed,
      // Holds of the automatic path say nothing about a rewrite.
      isAutoOn: !canPublish || env.NEWS_AUTO_PUBLISH === 'true',
      publishedToday: canPublish ? seen.publishedToday : 0,
    })
  return { draft, decide, options: { canPublish, shown: story.shown } }
}
