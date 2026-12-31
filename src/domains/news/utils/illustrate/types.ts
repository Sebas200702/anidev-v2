/**
 * @module domains/news/utils/illustrate/types
 */
import type { CatalogContext, StoryInput } from '@news/utils/story-input'

/** What an entry holds for each `catalog` block; an empty one is left out. */
export interface CatalogSections {
  synopsis?: string
  seasons?: CatalogContext['previous']
  staff?: CatalogContext['staff']
  cast?: CatalogContext['cast']
  songs?: CatalogContext['holds']['songs']
}

export type SectionName = keyof CatalogSections

/** What of the news picks the blocks and can contradict a list. */
export type IllustratedStory = Pick<
  StoryInput,
  'events' | 'relation' | 'claims' | 'dates' | 'deceased'
> &
  Partial<Pick<StoryInput, 'season'>>
