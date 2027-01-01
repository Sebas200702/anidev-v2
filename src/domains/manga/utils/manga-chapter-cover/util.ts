/**
 * Artwork of a chapter: the cover of the volume that collects it.
 *
 * @module domains/manga/utils/manga-chapter-cover/util
 */
import { withMediaRevision } from '@utils/media-revision'

/**
 * @param volume - Volume of the chapter; `null` when it is in none yet
 * @returns The volume cover (`/media` serves the manga cover for a volume with
 * no stored art), or the manga cover
 * @example
 * chapterCoverUrl(2, 5) // '/media/manga/2/volume/5?r=2'
 */
export const chapterCoverUrl = (
  malId: number,
  volume: number | null | undefined
): string =>
  withMediaRevision(
    volume && Number.isInteger(volume) && volume > 0
      ? `/media/manga/${malId}/volume/${volume}`
      : `/media/manga/${malId}/cover/large`
  )
