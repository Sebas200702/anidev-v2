/**
 * @module domains/news/showcase
 */
import { newsShowcaseEntries as listEntries } from './entries'
import { newsCtaShowcaseEntries } from './entries-cta'
import { newsReviewShowcaseEntries } from './entries-review'

export * from './entries'
export const newsShowcaseEntries = [
  ...listEntries,
  ...newsCtaShowcaseEntries,
  ...newsReviewShowcaseEntries,
]
