/**
 * What a draft gets beside its text: its artwork, and the lists of our catalog.
 *
 * @module domains/news/services/composer/extras
 */
import type { StoryRecord } from '@news/repositories/news-draft'
import { litArtwork } from '@news/services/lit-artwork'
import { newsArtworkService } from '@news/services/news-artwork'
import { isOtherMedium } from '@news/utils/other-medium'
import { isSureLink, isUsableLink } from '@news/utils/news-links'
import { logger } from '@utils/logger-util'

const mainOf = (story: StoryRecord) =>
  story.links.find((link) => link.isMain && isUsableLink(link))

/** An entry we chose is told to the editor, who confirms or changes it. */
export const chosenNote = (story: StoryRecord, name: string | null) => {
  const main = mainOf(story)
  return main && !isSureLink(main)
    ? `Chosen among the candidates, to be confirmed: ${name ?? main.id} (${main.type})`
    : undefined
}

export const artworkOf = async (story: StoryRecord) => {
  const main = mainOf(story)
  try {
    const images = main ? await newsArtworkService.options(main) : []
    return { images: await litArtwork(images, main), hasFailed: false }
  } catch (error) {
    logger.warn({ err: error, storyId: story.id }, 'News artwork not read')
    return { images: [], hasFailed: true }
  }
}

/**
 * Extra to the article: a failed read only leaves its lists out. An entry that
 * waits for a person, or of another medium than the news, gives none.
 */
export const contextOf = async (
  story: StoryRecord,
  names: readonly (string | null | undefined)[]
) => {
  const main = mainOf(story)
  const headlines = story.signals.map(({ title }) => title)
  if (!main || !isSureLink(main) || isOtherMedium(headlines, names)) return null
  try {
    return await newsArtworkService.context(main, story.signals)
  } catch (error) {
    logger.warn({ err: error, storyId: story.id }, 'News catalog not read')
    return null
  }
}
