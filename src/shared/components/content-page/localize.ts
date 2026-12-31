/**
 * Spanish copy of the static page content, applied before it is drawn.
 *
 * @module shared/components/content-page/localize
 * @remarks
 * The content stays in English in `@shared/content` and each string is its own
 * dictionary key; URLs, ids, icons and code samples are left alone.
 */
import { isTranslated, type Locale } from '@shared/i18n/locales'
import type { ContentBlock, ContentSection } from '@components/prose/types'
import { translator } from '@shared/i18n/translate'

type Translate = (text: string) => string

const localizeBlock = (t: Translate, block: ContentBlock): ContentBlock => {
  switch (block.type) {
    case 'p':
    case 'h3':
    case 'note':
    case 'illustrated':
      return { ...block, text: t(block.text) }
    case 'list':
      return { ...block, items: block.items.map(t) }
    case 'checklist':
      return {
        ...block,
        items: block.items.map((item) =>
          typeof item === 'string' ? t(item) : { ...item, text: t(item.text) }
        ),
      }
    case 'table':
      return {
        ...block,
        caption: t(block.caption),
        head: block.head.map(t),
        rows: block.rows.map((row) => row.map(t)),
      }
    case 'faq':
      return {
        ...block,
        items: block.items.map((item) => ({
          question: t(item.question),
          answer: t(item.answer),
        })),
      }
    case 'cards':
      return {
        ...block,
        items: block.items.map((card) => ({
          ...card,
          title: t(card.title),
          description: t(card.description),
          label: t(card.label),
        })),
      }
    case 'summary':
      return {
        ...block,
        items: block.items.map((item) => ({
          ...item,
          title: t(item.title),
          text: t(item.text),
        })),
      }
    case 'code':
      return block
  }
}

export const localizeSections = (
  locale: Locale | undefined,
  sections: readonly ContentSection[]
): ContentSection[] => {
  const t = translator(locale)
  return sections.map((section) => ({
    ...section,
    title: t(section.title),
    blocks: section.blocks.map((block) => localizeBlock(t, block)),
  }))
}

/** `December 26, 2026` in the reader's language; English stays as written. */
export const localizeDate = (
  locale: Locale | undefined,
  date: string
): string => {
  const time = Date.parse(`${date} UTC`)
  if (!isTranslated(locale) || Number.isNaN(time)) return date
  return new Date(time).toLocaleDateString(locale, {
    dateStyle: 'long',
    timeZone: 'UTC',
  })
}
