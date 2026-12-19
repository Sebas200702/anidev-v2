/**
 * Reading-time estimate of a content page.
 *
 * @module shared/components/content-page/reading-time
 */
import { parseInline } from '@components/prose/inline'
import type { ContentBlock, ContentSection } from '@components/prose/types'

/** Average adult reading speed used for the estimate. */
export const WORDS_PER_MINUTE = 220

const plain = (text: string): string =>
  parseInline(text)
    .map((token) => token.value)
    .join('')

/** Visible prose of one block (code samples are skimmed, not read). */
const blockText = (block: ContentBlock): string[] => {
  switch (block.type) {
    case 'p':
    case 'h3':
    case 'note':
      return [block.text]
    case 'list':
      return [...block.items]
    case 'checklist':
      return block.items.map((item) =>
        typeof item === 'string' ? item : item.text
      )
    case 'illustrated':
      return [block.text]
    case 'table':
      return [...block.head, ...block.rows.flat()]
    case 'faq':
      return block.items.flatMap((item) => [item.question, item.answer])
    case 'cards':
      return block.items.flatMap((card) => [card.title, card.description])
    case 'summary':
      return block.items.flatMap((item) => [item.title, item.text])
    case 'code':
      return []
  }
}

/**
 * Counts the words a reader goes through on a page.
 *
 * @param sections - Page sections in reading order
 * @returns Word count of titles and prose, markup and code samples excluded
 */
export const countWords = (sections: readonly ContentSection[]): number =>
  sections
    .flatMap((section) => [section.title, ...section.blocks.flatMap(blockText)])
    .map(plain)
    .reduce(
      (total, text) => total + text.split(/\s+/).filter(Boolean).length,
      0
    )

/**
 * Estimated minutes to read a page, never below one.
 *
 * @param sections - Page sections in reading order
 */
export const readingMinutes = (sections: readonly ContentSection[]): number =>
  Math.max(1, Math.ceil(countWords(sections) / WORDS_PER_MINUTE))
