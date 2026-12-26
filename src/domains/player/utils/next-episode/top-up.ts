/**
 * Lazy pages of upcoming episodes.
 *
 * @module domains/player/utils/next-episode/top-up
 * @remarks
 * The episode page only inlines the few episodes around the current one. The
 * rest of the series is read from the paginated episodes API when the queue
 * runs low, so a series of 1500 episodes never travels in the HTML.
 */
import { isReleased } from '@anime/utils/episode-release'
import type { EpisodeRelease } from '@anime/utils/episode-release'
import type { MediaItem } from '@player/types'
import { EPISODES_API_PAGE_SIZE } from './constants'
import type { UpcomingEpisode } from './upcoming'

/** What {@link fetchEpisodesAfter} learned. */
export interface EpisodesAfter {
  /** Episodes after the given number, in order. */
  episodes: UpcomingEpisode[]
  /** Episode count of the anime; `undefined` when the request failed. */
  total: number | undefined
}

type Fetcher = (url: string) => Promise<Pick<Response, 'ok' | 'json'>>

interface EpisodeRow {
  number?: unknown
  title?: unknown
  imageUrl?: unknown
  release?: EpisodeRelease | null
}

/**
 * Highest episode number of `malId` among the queued uids; `0` when none.
 */
export const getLastQueuedEpisode = (
  items: Readonly<Record<string, MediaItem>>,
  order: readonly string[],
  malId: number
): number =>
  order.reduce((last, uid) => {
    const item = items[uid]
    return item?.kind === 'episode' && item.payload.malId === malId
      ? Math.max(last, item.payload.number)
      : last
  }, 0)

const readRows = async (fetcher: Fetcher, url: string) => {
  try {
    const response = await fetcher(url)
    if (!response.ok) return undefined
    return (await response.json()) as {
      data?: EpisodeRow[]
      meta?: { total?: number }
    }
  } catch {
    return undefined
  }
}

/**
 * Reads the episodes numbered after `afterNumber` from the episodes API.
 *
 * @remarks
 * Fetches the API page that holds the number and the one before it: rows
 * are paged by position, so gaps in the numbering shift them to an earlier
 * page. Unreleased episodes are neither returned nor counted. Never throws; a
 * failure is an empty answer.
 */
export const fetchEpisodesAfter = async (
  malId: number,
  afterNumber: number,
  fetcher: Fetcher = (url) => fetch(url)
): Promise<EpisodesAfter> => {
  const page = Math.floor(afterNumber / EPISODES_API_PAGE_SIZE) + 1
  const pages = [...new Set([Math.max(1, page - 1), page])]
  const results = await Promise.all(
    pages.map((value) =>
      readRows(
        fetcher,
        `/api/anime/${malId}/episodes?page=${value}&limit=${EPISODES_API_PAGE_SIZE}`
      )
    )
  )
  const rows = results.flatMap((result) => result?.data ?? [])
  const total = results.find((result) => result?.meta?.total !== undefined)
    ?.meta?.total
  const byNumber = new Map<number, UpcomingEpisode>()
  const unaired = new Set<unknown>()
  for (const row of rows) {
    if (!isReleased(row.release ?? null, Date.now())) {
      unaired.add(row.number)
      continue
    }
    if (!Number.isInteger(row.number) || (row.number as number) <= afterNumber)
      continue
    const number = row.number as number
    byNumber.set(number, {
      number,
      title: typeof row.title === 'string' ? row.title : undefined,
      imageUrl: typeof row.imageUrl === 'string' ? row.imageUrl : undefined,
    })
  }
  return {
    episodes: [...byNumber.values()].sort((a, b) => a.number - b.number),
    total: total === undefined ? undefined : total - unaired.size,
  }
}
