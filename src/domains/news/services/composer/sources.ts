/**
 * The story as a model reads it on its source pages, checked by code. The page
 * text stays in memory until the second reading and goes nowhere else.
 *
 * @module domains/news/services/composer/sources
 */
import { readMainClaim, readNewsSources } from '@ai/agents/news-reader'
import type { CatalogEntry, SourcePage } from '@ai/tools'
import { toCatalogEntry } from '@news/mappers/catalog-entry'
import { readSourcePages } from '@news/services/source-pages'
import { factsOfReading, type ReadFacts } from '@news/utils/source-claims'
import {
  buildStoryInput,
  type StoryInput,
  type StoryMaterial,
} from '@news/utils/story-input'

export interface StorySources {
  pages: SourcePage[]
  readerProvider: string
}

export interface ReadStory {
  built: StoryInput
  /** `null`: written from the scraper's facts, so a person decides. */
  sources: StorySources | null
  isSuspicious: boolean
}

/** Studio news waits for a person; nothing else to stand on is no story. */
const isThin = ({ events, main }: StoryInput, { entries }: StoryMaterial) =>
  events[0] === 'business' ||
  (!main.isFound && !entries.some(({ context }) => context))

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

const withProvider = (found: ReadFacts, provider: string) => ({
  ...found,
  provider,
})

/** Asks once more when the first answer has no main claim that holds. */
const readFacts = async (
  pages: SourcePage[],
  entry: CatalogEntry | null,
  labelled: StoryInput
) => {
  const reading = await readNewsSources(pages, entry)
  const read = reading && {
    ...reading,
    found: factsOfReading(reading, pages, labelled),
  }
  if (read?.found?.isMainRead) return withProvider(read.found, read.provider)
  const again = await readMainClaim(pages)
  if (again?.claim) {
    const claims = [again.claim, ...(reading?.claims ?? [])]
    const second = factsOfReading(
      { main: again.claim, claims },
      pages,
      labelled
    )
    if (second?.isMainRead) return withProvider(second, again.provider)
  }
  return read?.found ? withProvider(read.found, read.provider) : null
}

export const readStorySources = async (
  material: StoryMaterial
): Promise<ReadStory> => {
  const labelled = buildStoryInput(material)
  if (isThin(labelled, material)) return unread(labelled)
  const { pages, isSuspicious } = await readSourcePages(material.signals)
  if (pages.length === 0) return unread(labelled, isSuspicious)
  const context = material.entries.find((entry) => entry.context)?.context
  const read = await readFacts(
    pages,
    context ? toCatalogEntry(context) : null,
    labelled
  )
  const built = read && buildStoryInput(material, read.facts)
  if (!read || !built?.main.isFound) {
    return unread(
      labelled,
      isSuspicious,
      'No model could read the news on its source page'
    )
  }
  const main = read.isMainRead
    ? built.main
    : { ...built.main, isConfirmed: false, why: 'No main claim was verified' }
  const sources = { pages, readerProvider: read.provider }
  return { built: { ...built, main }, sources, isSuspicious }
}
