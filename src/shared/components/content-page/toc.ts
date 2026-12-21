/**
 * Table-of-contents builder for content pages.
 *
 * @module shared/components/content-page/toc
 */
import type { ContentSection } from '@components/prose/types'
import type { TocEntry } from './types'

/** Sections needed before a table of contents is worth showing. */
export const MIN_TOC_SECTIONS = 3

/**
 * Builds the table of contents from the page sections.
 *
 * @param sections - Page sections in reading order
 * @returns One entry per section, or an empty list when there are too few
 *   sections for navigation to help
 * @throws {Error} When two sections share an id (anchors would collide)
 */
export const buildToc = (sections: readonly ContentSection[]): TocEntry[] => {
  const seen = new Set<string>()
  for (const { id } of sections) {
    if (seen.has(id)) throw new Error(`Duplicate section id: ${id}`)
    seen.add(id)
  }
  if (sections.length < MIN_TOC_SECTIONS) return []
  return sections.map(({ id, title }) => ({ id, title }))
}
