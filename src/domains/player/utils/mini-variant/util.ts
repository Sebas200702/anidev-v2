/**
 * Which mini-player layout an item kind uses.
 *
 * @module domains/player/utils/mini-variant/util
 * @remarks
 * Media (episodes, songs, trailers) play over time, so their mini card has a
 * transport with play/pause. A manga chapter is read page by page: its mini
 * is a compact reader card (FIG. 28) with page controls and no playback.
 */
import type { MediaItem } from '@player/types'

/** Layout family of the mini-player and the mobile bar. */
export type MiniVariant = 'media' | 'reader'

/** Layout used for an item kind. */
export const getMiniVariant = (kind: MediaItem['kind']): MiniVariant =>
  kind === 'manga' ? 'reader' : 'media'

/**
 * Unpadded page counter of the reader mini (`12 / 48`).
 *
 * @param position - Stored position, the zero-based current page
 * @param total - Pages in the chapter; `0` while it loads
 * @returns An empty string until the chapter length is known
 */
export const formatPageCounter = (position: number, total: number): string => {
  if (total <= 0) return ''
  const page = Math.min(total, Math.max(1, Math.round(position) + 1))
  return `${page} / ${total}`
}
