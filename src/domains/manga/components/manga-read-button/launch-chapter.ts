/**
 * Opens a chapter in the player from the hero read button.
 *
 * @module domains/manga/components/manga-read-button/launch-chapter
 */
import { playMangaChapter } from '@player/commands'
import { readIndex } from './controller'

/** @param chapters - Listed chapters, for the volume (cover) of this one */
export const launchChapter = (
  root: HTMLElement,
  chapterId: number | string,
  chapterNumber: number,
  chapters = readIndex(root)
): void => {
  const { language, title, artworkUrl, mangaType, malId } = root.dataset
  playMangaChapter({
    malId: Number(malId),
    chapterId: String(chapterId),
    chapterNumber,
    language: language ?? '',
    title: title ?? 'Manga',
    artworkUrl,
    volume: chapters.find(({ number }) => number === chapterNumber)?.volume,
    mangaType,
  })
}
