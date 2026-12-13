/**
 * Client rendering of the chapter rows (hydration of a pending list).
 *
 * @module domains/manga/components/manga-chapter-list/rows
 * @remarks
 * Mirrors the markup `manga-chapter-list.astro` renders on the server, with
 * the same class lists from `constants.ts`, and the same 100-per-page slice.
 */
import { paginateChapters } from '@manga/utils/manga-chapter-paging'
import {
  CHAPTER_NUMBER_CLASS,
  CHAPTER_PAGES_CLASS,
  CHAPTER_ROW_CLASS,
} from './constants'

/** Chapter as the chapters endpoint and the embedded index describe it. */
export interface ChapterRow {
  id: number
  number: number
  title: string | null
  pageCount: number | null
}

const span = (className: string, text: string): HTMLSpanElement => {
  const element = document.createElement('span')
  element.className = className
  element.textContent = text
  return element
}

/** One `<li>` row linking to the reader of `chapter`. */
export const renderRow = (
  malId: string,
  chapter: ChapterRow
): HTMLLIElement => {
  const item = document.createElement('li')
  const link = document.createElement('a')
  link.href = `/manga/${malId}/chapter/${chapter.id}`
  link.dataset.chapterId = String(chapter.id)
  link.dataset.chapterNumber = String(chapter.number)
  link.className = CHAPTER_ROW_CLASS
  link.append(
    span(CHAPTER_NUMBER_CLASS, `Ch. ${chapter.number}`),
    span('min-w-0 truncate', chapter.title ?? `Chapter ${chapter.number}`)
  )
  if (chapter.pageCount) {
    link.append(span(CHAPTER_PAGES_CLASS, `${chapter.pageCount} pg.`))
  }
  item.append(link)
  return item
}

/** Replaces the rows with the `page` slice of `chapters`. */
export const renderPage = (
  root: HTMLElement,
  chapters: readonly ChapterRow[],
  page: number
): void => {
  const rows = root.querySelector('[data-manga-chapter-rows]')
  if (!rows || chapters.length === 0) return
  const { items } = paginateChapters(chapters, page)
  rows.replaceChildren(
    ...items.map((c) => renderRow(root.dataset.malId ?? '', c))
  )
  root.querySelector('[data-manga-empty]')?.setAttribute('hidden', '')
}
