/**
 * Reading entry points of the manga detail page.
 *
 * @module domains/manga/components/manga-chapter-list/reading
 * @remarks
 * Owns the chapter data, so it wires what depends on it: the resume card
 * appears when progress is saved. The hero read button lives in
 * `manga-read-button` and works on every tab; "Add to queue" goes through
 * the player's picker (`QueueAddButton`).
 */
import {
  migrateLegacyProgress,
  scopedKeyPrefix,
} from '@player/utils/storage-scope'
import { PROGRESS_STORAGE_PREFIX } from '@player/engines/manga/constants'
import {
  collectProgress,
  pickStartChapter,
} from '@manga/utils/manga-reading-plan'

/** `[id, number, pageCount]`, newest first, as the server embeds it. */
export type ChapterIndex = [number, number, number][]

const readIndex = (root: HTMLElement): ChapterIndex => {
  try {
    const raw = root.querySelector('[data-manga-chapter-index]')?.textContent
    return raw ? (JSON.parse(raw) as ChapterIndex) : []
  } catch {
    return []
  }
}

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

const toChapters = (index: ChapterIndex) =>
  index.map(([id, number, pageCount]) => ({ id, number, pageCount }))

/** Applies the starting chapter to the resume card. */
export const syncReading = (
  root: HTMLElement,
  index = readIndex(root)
): void => {
  const malId = Number(root.dataset.malId)
  const chapters = toChapters(index)
  const choice = pickStartChapter(chapters, readProgress(malId))
  const { chapter } = choice
  if (!chapter) return
  const href = `/manga/${malId}/chapter/${chapter.id}`
  const resume = root.querySelector<HTMLElement>('[data-manga-resume]')
  if (!resume || choice.kind !== 'continue') return
  const total = chapter.pageCount ? ` / ${chapter.pageCount}` : ''
  const title = resume.querySelector('[data-manga-resume-title]')
  if (title) {
    title.textContent = `Chapter ${chapter.number} · page ${choice.page + 1}${total}`
  }
  const link = resume.querySelector<HTMLAnchorElement>(
    '[data-manga-resume-continue]'
  )
  if (link) {
    link.href = href
    link.dataset.chapterId = String(chapter.id)
    link.dataset.chapterNumber = String(chapter.number)
  }
  resume.hidden = false
}
