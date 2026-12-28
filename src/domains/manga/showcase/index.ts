/**
 * Public exports for the manga showcase unit.
 *
 * @module domains/manga/showcase
 */
import type { ShowcaseEntry } from '@components/showcase'
import { mangaShowcaseEntries as baseEntries } from './entries'
import { mangaDetailEntries } from './entries-detail'

/** Every manga showcase entry, detail page sections last. */
export const mangaShowcaseEntries: readonly ShowcaseEntry[] = [
  ...baseEntries,
  ...mangaDetailEntries,
]
