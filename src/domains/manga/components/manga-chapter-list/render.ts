/**
 * DOM updates of the chapter list while it hydrates.
 *
 * @module domains/manga/components/manga-chapter-list/render
 */
import { languageLabel } from '@manga/utils/language-label'

/** Chapter as the endpoint returns it. */
export interface ChapterRow {
  id: number
  number: number
  language: string
  title: string | null
  pageCount: number | null
}

/** Visible stage of the list. */
export type ListStage = 'loading' | 'ready' | 'empty'

const CLASS_ROW =
  'text-on-surface hover:bg-surface-raised flex items-center justify-between gap-4 px-4 py-3 text-sm'

const renderRow = (malId: string, chapter: ChapterRow): HTMLLIElement => {
  const item = document.createElement('li')
  const link = document.createElement('a')
  link.href = `/manga/${malId}/chapter/${chapter.id}`
  link.dataset.chapterId = String(chapter.id)
  link.dataset.chapterNumber = String(chapter.number)
  link.className = CLASS_ROW
  const label = document.createElement('span')
  label.className = 'font-medium'
  const titleSuffix = chapter.title ? ` — ${chapter.title}` : ''
  label.textContent = `Chapter ${chapter.number}${titleSuffix}`
  link.append(label)
  if (chapter.pageCount) {
    const pages = document.createElement('span')
    pages.className = 'text-on-surface-muted'
    pages.textContent = `${chapter.pageCount} p.`
    link.append(pages)
  }
  item.append(link)
  return item
}

/** Replaces the rows with `chapters`. */
export const renderChapters = (
  root: HTMLElement,
  malId: string,
  chapters: readonly ChapterRow[]
): void => {
  root
    .querySelector('[data-manga-chapter-rows]')
    ?.replaceChildren(...chapters.map((chapter) => renderRow(malId, chapter)))
}

/** Rebuilds the picker from the languages the manga has so far. */
export const renderLanguages = (
  root: HTMLElement,
  languages: readonly string[],
  active: string
): void => {
  const select = root.querySelector<HTMLSelectElement>('[data-manga-language]')
  if (!select) return
  const options = languages.map((code) => {
    const option = document.createElement('option')
    option.value = code
    option.textContent = languageLabel(code)
    option.selected = code === active
    return option
  })
  select.replaceChildren(...options)
  root
    .querySelector('[data-manga-language-form]')
    ?.toggleAttribute('hidden', languages.length < 2)
}

/** Shows the loading scrim, the rows, or the friendly empty state. */
export const setStage = (root: HTMLElement, stage: ListStage): void => {
  root.dataset.state = stage
  const panel = root.querySelector('[data-manga-searching]')
  panel?.toggleAttribute('hidden', stage === 'ready')
  root
    .querySelector('[data-manga-chapter-rows]')
    ?.toggleAttribute('hidden', stage !== 'ready')
  root
    .querySelector('[data-manga-status]')
    ?.toggleAttribute('hidden', stage === 'empty')
  root
    .querySelector('[data-manga-empty-copy]')
    ?.toggleAttribute('hidden', stage !== 'empty')
  root
    .querySelector('[data-manga-retry]')
    ?.toggleAttribute('hidden', stage !== 'empty')
}
