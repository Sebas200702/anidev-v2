/**
 * Types of the chapter page blocks mapper.
 *
 * @module domains/manga/mappers/chapter-page-blocks/types
 */
import type { Locale } from '@shared/i18n/locales'
import type { MangaChapterItem, MangaFullDetails } from '@manga/types'
import type { ItemNav } from '@player/components/item-context/types'
import type { MetaItem } from '@player/components/meta-list/types'

/** A chapter of the list, stored or known only from the catalog. */
export type PageChapter = Pick<
  MangaChapterItem,
  'number' | 'title' | 'pageCount' | 'volume'
> & { id: number | string }

/** What the chapter page knows when it builds its blocks. */
export interface ChapterPageBlocksInput {
  malId: number
  /** Stored id, or a numbered one (`n12`). */
  chapterId: number | string
  number: number
  language: string
  /** Chapters of the same language, any order. */
  chapters: readonly PageChapter[]
  manga: MangaFullDetails | null
  /** Reader URL of a chapter id. */
  hrefFor: (chapterId: number | string) => string
  /** Language of the drawn copy; English when missing. */
  locale?: Locale
}

/** Props of the chapter's `ItemContext`. */
export interface ChapterContextBlock {
  kind: 'chapter'
  aspect: 'page'
  code: string
  title: string
  imageUrl?: string
  meta: MetaItem[]
  description: null
  nav: ItemNav
}

/** Props of the manga's `ParentEntityCard`. */
export interface MangaEntityBlock {
  kind: 'manga'
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  href: string
  altTitle?: string
  imageUrl?: string
  meta: MetaItem[]
  genres: string[]
  synopsis: string | null
}

/** Both blocks of the chapter page; no entity without the manga record. */
export interface ChapterPageBlocks {
  context: ChapterContextBlock
  entity?: MangaEntityBlock
}
