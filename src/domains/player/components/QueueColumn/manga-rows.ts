/**
 * Manga extras of the queue column: row titles and the source chip.
 *
 * @module domains/player/components/QueueColumn/manga-rows
 */
import type { MediaItem } from '@player/types'
import { shownSubtitle } from '@player/utils/shown-subtitle'

/** Row title: the manga plus its chapter (`Berserk · Ch. 386`). */
export const getMangaRowTitle = (item: MediaItem): string =>
  item.kind === 'manga' && item.subtitle
    ? `${item.title} · ${shownSubtitle(item)}`
    : item.title

/**
 * Manga extras of the column: the manga the chapters come from. The next
 * chapter is the first "Up next" row, like in every other queue.
 */
export const getMangaExtras = (
  current: MediaItem | undefined
): { playingFrom?: string } =>
  current?.kind === 'manga' ? { playingFrom: current.title } : {}
