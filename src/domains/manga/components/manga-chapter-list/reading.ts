/**
 * Saved progress on the chapter list.
 *
 * @module domains/manga/components/manga-chapter-list/reading
 * @remarks
 * Marks the row to continue from (`data-state="current"`), dims the earlier
 * ones (`read`) and opens the volume that holds it. The hero read button
 * (`manga-read-button`) works on every tab.
 */
import { pickStartChapter } from '@manga/utils/manga-reading-plan'
import { readSavedProgress } from '@manga/utils/saved-progress'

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

/** Applies the saved progress to the rows on screen. */
export const markReading = (root: HTMLElement): void => {
  const malId = Number(root.dataset.malId)
  const chapters = readIndex(root).map(([id, number, pageCount]) => ({
    id,
    number,
    pageCount,
  }))
  const choice = pickStartChapter(chapters, readSavedProgress(malId))
  if (choice.kind !== 'continue') return
  const { number } = choice.chapter
  for (const row of root.querySelectorAll<HTMLElement>('[data-chapter-row]')) {
    const chapter = Number(row.dataset.chapterRow)
    if (chapter === number) {
      row.dataset.state = 'current'
      const volume = row.closest<HTMLDetailsElement>('[data-volume]')
      if (volume) volume.open = true
    } else if (chapter < number) {
      row.dataset.state = 'read'
    }
  }
}
