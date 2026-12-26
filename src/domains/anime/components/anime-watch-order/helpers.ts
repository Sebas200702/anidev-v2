/**
 * Pure helpers behind the AnimeWatchOrder list.
 *
 * @module domains/anime/components/anime-watch-order/helpers
 */
import type { AnimeWatchOrderEntry } from '@anime/types'
import type { OrderPathEntry } from '@components/order-path'
import { buildMediaUrl } from '@media/mappers/media-url'

/**
 * Meta line of an entry: `TV · Spring 2014 · 24 EP`, skipping unknown parts.
 *
 * @example
 * ```ts
 * getWatchOrderMeta({ type: 'Movie', premiered: '2020', episodes: 1 })
 * // 'Movie · 2020 · 1 EP'
 * ```
 */
export const getWatchOrderMeta = ({
  type,
  premiered,
  episodes,
}: Pick<AnimeWatchOrderEntry, 'type' | 'premiered' | 'episodes'>): string =>
  [type ?? '', premiered ?? '', episodes ? `${episodes} EP` : '']
    .filter(Boolean)
    .join(' · ')

/** `03` — positions padded to the width of the longest one. */
export const formatWatchOrderPosition = (position: number, total: number) =>
  String(position).padStart(Math.max(2, String(total).length), '0')

/**
 * "You're on N of M" summary, or `undefined` when no entry is current.
 */
export const getWatchOrderProgress = (
  entries: readonly AnimeWatchOrderEntry[]
): string | undefined => {
  const current = entries.find((entry) => entry.isCurrent)
  return current
    ? `You're on ${current.position} of ${entries.length}`
    : undefined
}

/**
 * `3/5` for the hero shortcut, or `undefined` when no entry is current.
 */
export const getWatchOrderShortLabel = (
  entries: readonly AnimeWatchOrderEntry[]
): string | undefined => {
  const current = entries.find((entry) => entry.isCurrent)
  return current ? `${current.position}/${entries.length}` : undefined
}

/** Width of the path posters. */
const PATH_POSTER_WIDTH = 320

/** The watch order as the poster path under the player draws it. */
export const toWatchPathEntries = (
  entries: readonly AnimeWatchOrderEntry[]
): OrderPathEntry[] =>
  entries.map((entry) => ({
    position: entry.position,
    label: formatWatchOrderPosition(entry.position, entries.length),
    href: entry.href,
    title: entry.title,
    titleEnglish: entry.titleEnglish,
    titleJapanese: entry.titleJapanese,
    imageUrl: buildMediaUrl({
      entity: 'anime',
      entity_id: entry.malId,
      type: 'poster',
      size: 'large',
      source: 'myanimelist',
      width: PATH_POSTER_WIDTH,
    }),
    meta: getWatchOrderMeta(entry),
    isCurrent: entry.isCurrent,
  }))
