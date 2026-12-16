/**
 * Client rendering of the chapter rows (hydration of a pending list).
 *
 * @module domains/manga/components/manga-chapter-list/rows
 * @remarks
 * Mirrors the markup `manga-chapter-list.astro` renders on the server, with
 * the same class lists from `constants.ts`, and the same 100-per-page slice.
 * Each row's add-to-queue button is cloned from the server's
 * `<template data-chapter-queue>`, so its markup has one source.
 */
import { applyPhase } from './loader'
import { paginateChapters } from '@manga/utils/manga-chapter-paging'
import {
  CHAPTER_DATE_CLASS,
  CHAPTER_ITEM_CLASS,
  CHAPTER_META_CLASS,
  CHAPTER_NUMBER_CLASS,
  CHAPTER_PAGES_CLASS,
  CHAPTER_ROW_CLASS,
  CHAPTER_THUMB_CLASS,
} from './constants'
import { formatChapterDate } from './format'

/** Chapter as the chapters endpoint and the embedded index describe it. */
export interface ChapterRow {
  id: number
  number: number
  title: string | null
  pageCount: number | null
  volume?: number | null
  /** `YYYY-MM-DD` from the metadata catalog. */
  publishedAt?: string | null
  /** `/media` URL of the volume (or manga) cover. */
  thumbnailUrl?: string
}

const span = (className: string, text: string): HTMLSpanElement => {
  const element = document.createElement('span')
  element.className = className
  element.textContent = text
  return element
}

const thumbnail = (src: string): HTMLImageElement => {
  const image = document.createElement('img')
  image.src = src
  image.alt = ''
  image.loading = 'lazy'
  image.decoding = 'async'
  image.width = 28
  image.height = 40
  image.className = CHAPTER_THUMB_CLASS
  return image
}

/** Release date and page count, grouped on the row's right end. */
const meta = (chapter: ChapterRow): HTMLSpanElement => {
  const group = span(CHAPTER_META_CLASS, '')
  const label = chapter.publishedAt && formatChapterDate(chapter.publishedAt)
  if (chapter.publishedAt && label) {
    const time = document.createElement('time')
    time.className = CHAPTER_DATE_CLASS
    time.dateTime = chapter.publishedAt
    time.textContent = label
    group.append(time)
  }
  if (chapter.pageCount) {
    group.append(span(CHAPTER_PAGES_CLASS, `${chapter.pageCount} pg.`))
  }
  return group
}

const createQueueButton = (
  template: HTMLTemplateElement | null,
  chapter: ChapterRow
): HTMLElement | undefined => {
  const button = template?.content.firstElementChild?.cloneNode(true)
  if (!(button instanceof HTMLElement)) return undefined
  const label = `Add chapter ${chapter.number} to queue`
  button.dataset.queueChapterId = String(chapter.id)
  button.dataset.queueNumber = String(chapter.number)
  button.setAttribute('aria-label', label)
  button.setAttribute('title', label)
  return button
}

/** One `<li>` row linking to the reader of `chapter`. */
export const renderRow = (
  malId: string,
  chapter: ChapterRow,
  queueTemplate: HTMLTemplateElement | null = null
): HTMLLIElement => {
  const item = document.createElement('li')
  item.className = CHAPTER_ITEM_CLASS
  const link = document.createElement('a')
  link.href = `/manga/${malId}/chapter/${chapter.id}`
  link.dataset.chapterId = String(chapter.id)
  link.dataset.chapterNumber = String(chapter.number)
  link.className = CHAPTER_ROW_CLASS
  if (chapter.thumbnailUrl) link.append(thumbnail(chapter.thumbnailUrl))
  link.append(
    span(CHAPTER_NUMBER_CLASS, `Ch. ${chapter.number}`),
    span('min-w-0 truncate', chapter.title ?? `Chapter ${chapter.number}`),
    meta(chapter)
  )
  item.append(link)
  const button = createQueueButton(queueTemplate, chapter)
  if (button) item.append(button)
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
  const template = root.querySelector<HTMLTemplateElement>(
    'template[data-chapter-queue]'
  )
  rows.replaceChildren(
    ...items.map((c) => renderRow(root.dataset.malId ?? '', c, template))
  )
  applyPhase(root, 'done')
}
