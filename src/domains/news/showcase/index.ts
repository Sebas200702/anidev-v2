/**
 * @module domains/news/showcase
 */
import { newsShowcaseEntries as listEntries } from './entries'
import { newsCtaShowcaseEntries } from './entries-cta'

export * from './entries'
export const newsShowcaseEntries = [...listEntries, ...newsCtaShowcaseEntries]
