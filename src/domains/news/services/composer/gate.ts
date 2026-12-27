/**
 * Adds the artwork to a draft, reads it again and builds what decides, inside
 * the storing transaction, whether it publishes itself.
 *
 * @module domains/news/services/composer/gate
 */
import { env } from '@config/env'
import {
  type Evidence,
  newsDraftRepository,
  type StoryRecord,
} from '@news/repositories/news-draft'
import { litArtwork } from '@news/services/lit-artwork'
import { newsArtworkService } from '@news/services/news-artwork'
import type { NewsDraft } from '@news/types'
import { newsDoubts, type Reading } from '@news/utils/news-doubts'
import { isSureLink, isUsableLink } from '@news/utils/news-links'
import { sentencesOf } from '@news/utils/news-doubts/sentences'
import { pickArtwork } from '@news/utils/pick-artwork'
import { unsupported } from '@news/utils/source-claims'
import { NEWS_LANGUAGE } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'
import { markOf } from './mark'
import { readAgain, textsOf } from './reading'
import type { ReadStory } from './sources'

const mainOf = (story: StoryRecord) =>
  story.links.find((link) => link.isMain && isUsableLink(link))

/** An entry we chose is told to the editor, who confirms or changes it. */
const chosenNote = (story: StoryRecord, name: string | null) => {
  const main = mainOf(story)
  return main && !isSureLink(main)
    ? `Chosen among the candidates, to be confirmed: ${name ?? main.id} (${main.type})`
    : undefined
}

const artworkOf = async (story: StoryRecord) => {
  const main = mainOf(story)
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
  { built, sources, isSuspicious }: ReadStory,
  written: NewsDraft,
  /** `false` for a rewrite an editor asked for: it never publishes. */
  canPublish: boolean,
  unclearEntry?: string
) => {
  const art = await artworkOf(story)
  const draft = { ...written, body: [...written.body, ...art.blocks] }
  const isAutoOn = env.NEWS_AUTO_PUBLISH === 'true'
  const known = {
    draft,
    type: story.type,
    events: built.events,
    language: NEWS_LANGUAGE,
    main: built.main,
    hasFailed: art.hasFailed,
    isSuspicious,
    deceased: built.deceased,
    unclearEntry: unclearEntry ?? chosenNote(story, built.subject),
    unsupported: sources
      ? unsupported(sentencesOf(textsOf(written)), built)
      : [],
  }
  // Read again under the lock: this one only spares a useless reading.
  const usedToday =
    canPublish && isAutoOn ? await newsDraftRepository.publishedToday() : 0
  // The free checks first: a second model reads only what could publish.
  const free = newsDoubts({
    ...known,
    reading: { status: 'skipped' },
    hasSureMain: story.links.some((link) => link.isMain && isSureLink(link)),
    isAdult: false,
    isStillShown: true,
    isAutoOn,
    publishedToday: usedToday,
  })
  const isDue = canPublish && free.length === 1 && free[0].code === 'no-reading'
  const reading: Reading =
    isDue && sources
      ? await readAgain(sources, built.input.catalog, draft)
      : { status: 'skipped' }
  const decide = (seen: Evidence) =>
    newsDoubts({
      ...seen,
      ...known,
      reading,
      // Holds of the automatic path say nothing about a rewrite.
      isAutoOn: !canPublish || isAutoOn,
      publishedToday: canPublish ? seen.publishedToday : 0,
    })
  const options = {
    canPublish,
    isAutomatic: canPublish,
    shown: story.shown,
    mark: markOf(story),
  }
  return { draft, decide, options }
}
