/**
 * DOM side of the hero read button: applies a read state to the link.
 *
 * @module domains/manga/components/manga-read-button/controller
 */
import {
  migrateLegacyProgress,
  scopedKeyPrefix,
} from '@player/utils/storage-scope'
import { PROGRESS_STORAGE_PREFIX } from '@player/engines/manga/constants'
import { collectProgress } from '@manga/utils/manga-reading-plan'
import { resolveReadState } from '@manga/utils/manga-read-state'
import type { ReadChapter, ReadState } from '@manga/utils/manga-read-state'

const ROOT = '[data-manga-read-root]'
export const LINK = '[data-manga-read]'

export const findRoot = (): HTMLElement | null =>
  document.querySelector<HTMLElement>(ROOT)

const readProgress = (malId: number): Map<number, number> => {
  try {
    migrateLegacyProgress()
    const entries: [string, string | null][] = []
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      if (key) entries.push([key, localStorage.getItem(key)])
    }
    return collectProgress(
      entries,
      malId,
      scopedKeyPrefix(PROGRESS_STORAGE_PREFIX)
    )
  } catch {
    return new Map()
  }
}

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
    progress: readProgress(malId),
  })
  if (state.kind === 'ready') applyReady(root, state)
  return state
}

/** Re-applies the embedded list so "Continue ch. N" shows saved progress. */
export const syncReadButton = (): void => {
  const root = findRoot()
  const raw = root?.querySelector('[data-manga-read-index]')?.textContent
  const link = root?.querySelector<HTMLElement>(LINK)
  if (!root || !raw || link?.dataset.state !== 'ready') return
  try {
    const index = JSON.parse(raw) as [number, number, number][]
    applyChapters(
      root,
      index.map(([id, number, pageCount]) => ({ id, number, pageCount })),
      false
    )
  } catch {
    // keep the server-rendered link
  }
}
