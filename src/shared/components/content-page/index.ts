/**
 * Public exports for the long-form content page layout.
 *
 * @module shared/components/content-page
 *
 * @see {@link ContentPage}
 */

export { default as ContentPage } from './content-page.astro'
export { buildToc, MIN_TOC_SECTIONS } from './toc'
export type { ContentPageProps, TocEntry } from './types'
export { countWords, readingMinutes, WORDS_PER_MINUTE } from './reading-time'
