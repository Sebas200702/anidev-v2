/**
 * Types of the chapter page blocks mapper.
 *
 * @module domains/manga/mappers/chapter-page-blocks/types
 */
import type { MangaChapterItem } from '@manga/services/manga-chapters/types'
import type { MangaFullDetails } from '@manga/types'
import type { ItemNav } from '@player/components/ItemContext/types'
import type { MetaItem } from '@player/components/MetaList/types'

/** What the chapter page knows when it builds its blocks. */
export interface ChapterPageBlocksInput {
  malId: number
  chapterId: number
  number: number
  language: string
  /** Chapters of the same language, any order. */
  chapters: readonly MangaChapterItem[]
  manga: MangaFullDetails | null
  /** Reader URL of a chapter id. */
  hrefFor: (chapterId: number) => string
}

/** Props of the chapter's `ItemContext`. */
export interface ChapterContextBlock {
  kind: 'chapter'
  aspect: 'page'
  kicker: string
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
