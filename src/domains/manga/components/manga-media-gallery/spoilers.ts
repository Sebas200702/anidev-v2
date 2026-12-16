/**
 * Which covers are safe to show for a reader's progress.
 *
 * @module domains/manga/components/manga-media-gallery/spoilers
 */
import type { ChapterVolume } from './types'

/**
 * Furthest volume the reader has opened.
 *
 * @param chapterVolumes - Volume of each stored chapter
 * @param progress - Saved page per chapter id
 * @returns `0` when nothing read maps to a volume
 */
export const getReachedVolume = (
  chapterVolumes: readonly ChapterVolume[],
  progress: ReadonlyMap<number, number>
): number =>
  chapterVolumes.reduce(
    (reached, [id, volume]) =>
      progress.has(id) ? Math.max(reached, volume) : reached,
    0
  )
