/**
 * The story as a model reads it on its source pages, checked by code. The page
 * text stays in memory until the second reading and goes nowhere else.
 *
 * @module domains/news/services/composer/sources
 */
import type { SourcePage } from '@ai/tools'
import { env } from '@config/env'
import { toCatalogEntry } from '@news/mappers/catalog-entry'
import { hasArticlePage, readSourcePages } from '@news/services/source-pages'
import {
  buildStoryInput,
  isBrief,
  type StoryInput,
  type StoryMaterial,
} from '@news/utils/story-input'
import { mustWait, readPages } from './reader'

export interface StorySources {
  pages: SourcePage[]
  readerProvider: string
}

export interface ReadStory {
  built: StoryInput
  /** `null`: written from the scraper's facts, so a person decides. */
  sources: StorySources | null
  isSuspicious: boolean
  /** A model failed on its pages and will be asked again later. */
  isWaiting?: boolean
}

const unread = (
  built: StoryInput,
  isSuspicious = false,
  /** Why, when there was a page to read. */
  reason?: string
): ReadStory => ({
  built: {
    ...built,
    main: {
      ...built.main,
      isConfirmed: false,
      why: reason || built.main.why || 'No model confirmed it on a source page',
    },
  },
  sources: null,
  isSuspicious,
})

/**
 * Whether a page adds what the draft needs: enough facts for an article, or
 * the proof an automatic publication asks for.
 */
const needsPages = (labelled: StoryInput) =>
  env.NEWS_AUTO_PUBLISH === 'true' || isBrief(labelled)

export const readStorySources = async (
  material: StoryMaterial
): Promise<ReadStory> => {
  const labelled = buildStoryInput(material)
  // Studio news waits for a person, and what nobody could read costs no model.
  if (!labelled.main.isFound || !needsPages(labelled)) return unread(labelled)
  const { signals } = material
  const urls = signals.flatMap(({ url }) => (url ? [url] : []))
  if (!hasArticlePage(signals)) return unread(labelled)
  if (await mustWait(urls)) return { ...unread(labelled), isWaiting: true }
  const { pages, isSuspicious } = await readSourcePages(signals)
  if (pages.length === 0) return unread(labelled, isSuspicious)
  const context = material.entries.find((entry) => entry.context)?.context
  const { found: read, isWaiting } = await readPages(
    urls,
    pages,
    context ? toCatalogEntry(context) : null,
    labelled
  )
  const built = read && buildStoryInput(material, read.facts)
  if (!read || !built?.main.isFound) {
    const why = 'No model could read the news on its source page'
    return { ...unread(labelled, isSuspicious, why), isWaiting }
  }
  const main = read.isMainRead
    ? built.main
    : { ...built.main, isConfirmed: false, why: 'No main claim was verified' }
  const sources = { pages, readerProvider: read.provider }
  return { built: { ...built, main }, sources, isSuspicious, isWaiting }
}
