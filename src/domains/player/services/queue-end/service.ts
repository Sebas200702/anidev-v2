/**
 * What happens when the last thing of the queue ends.
 *
 * @module domains/player/services/queue-end/service
 * @remarks
 * "Stop" does nothing. "Start again" goes back to the first item of the
 * queue (or replays the only one). "Play something similar" asks the server
 * for songs or anime that share a genre with what just played, queues them
 * and goes on to the first; if there is nothing similar it just stops.
 */
import { dispatch } from '@player/commands'
import { markAuto } from '@player/services/queue'
import type { MediaItem, QueueOnEnd } from '@player/types'
import { createMusicItem } from '@player/utils/music-item'
import { createEpisodeQueueItem } from '@player/utils/queue-add'

type Send = typeof dispatch

interface Deps {
  send?: Send
  fetchJson?: (url: string) => Promise<unknown>
}

const getJson = async (url: string): Promise<unknown> => {
  const response = await fetch(url)
  return response.ok ? response.json() : undefined
}

interface Items {
  data?: { items?: Record<string, unknown>[] }
}

/** The items a similar answer stands for. */
const toQueueItems = (item: MediaItem, body: unknown): MediaItem[] => {
  const rows = (body as Items | undefined)?.data?.items ?? []
  if (item.kind === 'music')
    return rows.flatMap(({ musicId, title }) => {
      const queued = createMusicItem({
        audioUrl: `/media/music/${musicId}/audio`,
        title: String(title),
      })
      return queued ? [queued] : []
    })
  return rows.slice(0, 1).map(({ malId, title }) =>
    createEpisodeQueueItem({
      malId: Number(malId),
      number: 1,
      animeTitle: String(title),
    })
  )
}

const similarUrl = (item: MediaItem): string | undefined => {
  if (item.kind === 'music')
    return `/api/user/queue/similar?kind=music&id=${item.payload.musicId}`
  if (item.kind === 'episode')
    return `/api/user/queue/similar?kind=anime&id=${item.payload.malId}`
  return undefined
}

/**
 * Applies the choice for the item that ended last.
 *
 * @returns Whether the queue went on to something
 */
export const runQueueEnd = async (
  onEnd: QueueOnEnd,
  item: MediaItem,
  { send = dispatch, fetchJson = getJson }: Deps = {}
): Promise<boolean> => {
  if (onEnd === 'stop') return false
  if (onEnd === 'restart') {
    send({ type: 'next', reason: 'ended', wrap: true })
    return true
  }
  const url = similarUrl(item)
  if (!url) return false
  let items: MediaItem[] = []
  try {
    items = toQueueItems(item, await fetchJson(url))
  } catch {
    // Nothing to offer is the same as stopping.
  }
  if (items.length === 0) return false
  send({ type: 'enqueueMany', items: items.map(markAuto) })
  send({ type: 'next', reason: 'user' })
  return true
}
