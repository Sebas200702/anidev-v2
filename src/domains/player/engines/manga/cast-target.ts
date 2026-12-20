/**
 * Cast target of a manga page: the image the reader shows.
 *
 * @module domains/player/engines/manga/cast-target
 * @remarks
 * Pages have no timeline, so the position is always `0`; the receiver just
 * shows the image. The format comes from a known image extension.
 */
import type { MangaPage } from '@player/manga-sources'
import type { CastTarget, MangaItem } from '@player/types'
import { FALLBACK_IMAGE_FORMAT, PAGE_IMAGE_EXTENSIONS } from './constants'

const EXTENSION = /\.([a-z0-9]+)$/i

/**
 * Image format of `url` (`jpg`, `webp`...), `image` when it has no known
 * image extension (signed proxy URLs end in a signature, not a format).
 */
export const imageFormatOf = (url: string): string => {
  const path = url.split(/[?#]/)[0] ?? ''
  const extension = EXTENSION.exec(path)?.[1]?.toLowerCase() ?? ''
  return PAGE_IMAGE_EXTENSIONS.has(extension)
    ? extension
    : FALLBACK_IMAGE_FORMAT
}

/**
 * Cast target for the page at `index` of a chapter.
 *
 * @param item - The chapter being read
 * @param page - The page on screen
 * @param index - Zero-based page index
 * @param total - Pages in the chapter
 */
export const buildPageTarget = (
  item: MangaItem,
  page: MangaPage,
  index: number,
  total: number
): CastTarget => {
  const subtitle = [item.subtitle, `Page ${index + 1} / ${total}`]
    .filter(Boolean)
    .join(' · ')
  return {
    url: page.url,
    format: imageFormatOf(page.url),
    title: item.title,
    subtitle,
    metadata: {
      kind: 'manga',
      title: item.title,
      subtitle,
      images: [item.artworkUrl ?? page.url],
    },
    position: 0,
  }
}
