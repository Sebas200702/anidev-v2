/**
 * schema.org `FAQPage` structured data for the FAQ content.
 *
 * @module shared/components/faq-list/json-ld
 * @see https://developers.google.com/search/docs/appearance/structured-data/faqpage
 */
import { parseInline } from '@components/prose/inline'
import type { ContentSection } from '@components/prose/types'

/** Plain text of a string with inline markup (links keep their label). */
const plain = (text: string): string =>
  parseInline(text)
    .map((token) => token.value)
    .join('')

/**
 * Builds the `FAQPage` JSON-LD object from the FAQ sections.
 *
 * @param sections - Sections whose `faq` blocks hold the questions
 * @returns A serializable object, one `Question` per FAQ item in page order
 */
export const buildFaqJsonLd = (sections: readonly ContentSection[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: sections
    .flatMap((section) => section.blocks)
    .flatMap((block) => (block.type === 'faq' ? block.items : []))
    .map((item) => ({
      '@type': 'Question',
      name: plain(item.question),
      acceptedAnswer: { '@type': 'Answer', text: plain(item.answer) },
    })),
})
