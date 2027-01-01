/**
 * DOM side of the hero read button: applies a read state to the link.
 *
 * @module domains/manga/components/manga-read-button/controller
 */
import { readSavedProgress } from '@manga/utils/saved-progress'
import {
  resolveReadState,
  type ReadChapter,
  type ReadState,
} from '@manga/utils/manga-read-state'

const ROOT = '[data-manga-read-root]'
export const LINK = '[data-manga-read]'

export const findRoot = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(ROOT)

/** Points the link at a ready state: href, chapter data and label. */
const applyReady = (
  root: HTMLElement,
  state: Extract<ReadState, { kind: 'ready' }>
): void => {
  const link = root.querySelector<HTMLAnchorElement>(LINK)
  if (!link) return
  link.href = state.href
  link.dataset.state = 'ready'
  link.dataset.chapterId = String(state.chapterId)
  link.dataset.chapterNumber = String(state.chapterNumber)
  const label = link.querySelector('[data-manga-read-label]')
  if (label) label.textContent = state.label
}

/** Resolves a chapter list (with saved progress) and applies it if ready. */
export const applyChapters = (
  root: HTMLElement,
  chapters: readonly ReadChapter[],
  pending: boolean
): ReadState => {
  const malId = Number(root.dataset.malId)
  const state = resolveReadState({
    malId,
    chapters,
    pending,
    progress: readSavedProgress(malId),
  })
  if (state.kind === 'ready') applyReady(root, state)
  return state
}

type IndexEntry = [number, number, number, (number | null)?]

/** Chapters the page embedded beside the button; `[]` without a list. */
export const readIndex = (root: HTMLElement): ReadChapter[] => {
  const raw = root.querySelector('[data-manga-read-index]')?.textContent
  try {
    return (JSON.parse(raw || '[]') as IndexEntry[]).map(
      ([id, number, pageCount, volume]) => ({ id, number, pageCount, volume })
    )
  } catch {
    return []
  }
}

/** Re-applies the embedded list so "Continue ch. N" shows saved progress. */
export const syncReadButton = (): void => {
  const root = findRoot()
  const link = root?.querySelector<HTMLElement>(LINK)
  if (!root || link?.dataset.state !== 'ready') return
  // Nothing embedded: keep the server-rendered link.
  const chapters = readIndex(root)
  if (chapters.length > 0) applyChapters(root, chapters, false)
}
