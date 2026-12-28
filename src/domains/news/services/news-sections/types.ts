/**
 * @module domains/news/services/news-sections/types
 */
import type { NewsBlock } from '@news/types'

export type SectionName =
  | Extract<NewsBlock, { type: 'catalog' }>['section']
  /** Of a dead author: no block is stored for it. */
  | 'works'

export interface SectionRow {
  name: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  href?: string
  image?: string | null
  thumb: 'portrait' | 'square'
  meta?: string
  /** A second entity of the row: who voices the character. */
  person?: { name: string; href: string }
}

export interface ArticleSection {
  text?: string
  rows?: SectionRow[]
}

/** Only the sections that have something to show. */
export type ArticleSections = Partial<Record<SectionName, ArticleSection>>
