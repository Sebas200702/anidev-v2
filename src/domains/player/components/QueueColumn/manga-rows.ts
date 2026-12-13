/**
 * Manga extras of the queue column: row titles, source chip, next card.
 *
 * @module domains/player/components/QueueColumn/manga-rows
 */
import type { MediaItem } from '@player/types'

/** Next-chapter card shown above the queue (manga FIG. 03). */
export interface UpNextCard {
  uid: string
  title: string
  /** For example `CH. 119`. */
  chapterLabel: string
  artworkUrl?: string
}

/** Row title: the manga plus its chapter (`Berserk · Ch. 386`). */
export const getMangaRowTitle = (item: MediaItem): string =>
  item.kind === 'manga' && item.subtitle
    ? `${item.title} · ${item.subtitle}`
    : item.title

/**
 * Card and source chip of a manga queue.
 *
 * @returns Nothing for queues whose current item is not a chapter
 */
export const getMangaExtras = (
  current: MediaItem | undefined,
  upcoming: readonly MediaItem[]
): { playingFrom?: string; upNext?: UpNextCard } => {
  if (current?.kind !== 'manga') return {}
  const next = upcoming[0]
  if (next?.kind !== 'manga') return { playingFrom: current.title }
  return {
    playingFrom: current.title,
    upNext: {
      uid: next.uid,
      title: getMangaRowTitle(next),
      chapterLabel: (next.subtitle ?? '').toUpperCase(),
      artworkUrl: next.artworkUrl,
    },
  }
}
