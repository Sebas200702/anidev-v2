/**
 * Showcase entries for the manga domain's components.
 *
 * @module domains/manga/showcase/entries
 * @see {@link module:pages/showcase}
 */
import type { ShowcaseEntry } from '@components/showcase'
import { mangaChapterEntries } from './entries-chapters'
import { mangaGalleryEntries } from './entries-gallery'
import { mangaHeroEntries } from './entries-hero'
import { mangaReaderEntries } from './entries-reader'

/** Every manga component, in index order. */
export const mangaShowcaseEntries: readonly ShowcaseEntry[] = [
  ...mangaHeroEntries,
  ...mangaChapterEntries,
  ...mangaGalleryEntries,
  ...mangaReaderEntries,
]
