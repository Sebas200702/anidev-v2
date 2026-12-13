/**
 * Reader hand-off of the manga page.
 *
 * @module domains/manga/utils/manga-page/reader-props
 */
import type { MangaFullDetails } from '@manga/types'

/**
 * What the chapter list gives the player for a launched chapter, so the queue
 * row, the mini player and the reader show the manga instead of a placeholder.
 *
 * @example
 * ```ts
 * <MangaChapterList malId={full.malId} state={chapters} {...buildReaderProps(full)} />
 * ```
 */
export const buildReaderProps = ({
  title,
  imageUrl,
  type,
  volumes,
}: Pick<MangaFullDetails, 'title' | 'imageUrl' | 'type' | 'volumes'>) => ({
  title,
  artworkUrl: imageUrl ?? undefined,
  mangaType: type ?? undefined,
  volumes: volumes || undefined,
})
