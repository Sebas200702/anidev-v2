/**
 * Reading entry points of the manga detail page.
 *
 * @module domains/manga/components/manga-chapter-list/reading
 * @remarks
 * Owns the chapter data, so it wires what depends on it: the hero's
 * `data-manga-read` link becomes "Continue ch. N" when progress is saved,
 * the resume card appears, and `data-manga-queue` queues the starting chapter
 * plus the following ones. Launching goes through the player commands, as
 * the chapter links do.
 */
import { dispatch, playMangaChapter } from '@player/commands'
import { playerStore } from '@player/stores/use-player-store/store'
import { createMangaItem } from '@player/utils/manga-item'
import {
  collectProgress,
  getFollowingChapters,
  pickStartChapter,
  QUEUE_CHAPTER_LIMIT,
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
    const entries: [string, string | null][] = []
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i)
      if (key) entries.push([key, localStorage.getItem(key)])
    }
    return collectProgress(entries, malId)
  } catch {
    return new Map()
  }
}

const toChapters = (index: ChapterIndex) =>
  index.map(([id, number, pageCount]) => ({ id, number, pageCount }))

const toInput = (root: HTMLElement, id: number, number: number) => ({
  malId: Number(root.dataset.malId),
  chapterId: String(id),
  chapterNumber: number,
  language: root.dataset.language ?? '',
  title: root.dataset.title ?? 'Manga',
  artworkUrl: root.dataset.artworkUrl,
  mangaType: root.dataset.mangaType,
})

/** Applies the starting chapter to the hero link and the resume card. */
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
  const read = document.querySelector<HTMLAnchorElement>('[data-manga-read]')
  if (read) {
    read.href = href
    read.dataset.chapterId = String(chapter.id)
    read.dataset.chapterNumber = String(chapter.number)
    const label = read.querySelector('[data-manga-read-label]')
    if (label) {
      label.textContent =
        choice.kind === 'continue'
          ? `Continue ch. ${chapter.number}`
          : 'Start reading'
    }
  }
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

/** Launches the hero's read link through the player (then it navigates). */
export const launchHeroRead = (root: HTMLElement, event: MouseEvent): void => {
  const link = (event.target as Element).closest<HTMLAnchorElement>(
    '[data-manga-read]'
  )
  if (!link || event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const { chapterId, chapterNumber } = link.dataset
  if (!chapterId) return
  playMangaChapter(toInput(root, Number(chapterId), Number(chapterNumber)))
}

/** Queues the starting chapter and the next ones, skipping queued ones. */
export const queueFollowing = (root: HTMLElement): void => {
  const chapters = toChapters(readIndex(root))
  const { chapter } = pickStartChapter(
    chapters,
    readProgress(Number(root.dataset.malId))
  )
  if (!chapter) return
  const { queue } = playerStore.getState()
  const known = new Set(queue.order.map((uid) => queue.items[uid]?.resourceId))
  const items = [
    chapter,
    ...getFollowingChapters(chapters, chapter.id, QUEUE_CHAPTER_LIMIT),
  ]
    .map(({ id, number }) => createMangaItem(toInput(root, id, number)))
    .filter(({ resourceId }) => !known.has(resourceId))
  if (items.length > 0) dispatch({ type: 'enqueueMany', items })
}
