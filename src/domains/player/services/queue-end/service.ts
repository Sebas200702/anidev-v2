/**
 * What happens when the last thing of the queue ends.
 *
 * @module domains/player/services/queue-end/service
 * @remarks
 * One choice for episodes, chapters and songs. "Stop" does nothing. "Start
 * again" goes back to the first item of the queue. "Next season" queues
 * episode 1 of the direct sequel (chapter 1 for a manga) and falls back to
 * "similar" when there is none, or for a song. "Play something similar" asks
 * the server for songs, anime or manga that share a genre with what just
 * played, queues them and goes on to the first; with nothing to offer it just
 * stops. "Exit" closes the player and opens the page of the title.
 */
import { dispatch } from '@player/commands'
import { markAuto } from '@player/services/queue'
import type { MediaItem, QueueOnEnd } from '@player/types'
import { buildCatalogHref } from '@shared/utils/entity-route'
import { toNextItems, toSimilarItems } from './items'

type Send = typeof dispatch

interface Deps {
  send?: Send
  fetchJson?: (url: string) => Promise<unknown>
  /** Opens a page through the client router. */
  go?: (href: string) => void | Promise<void>
}

const getJson = async (url: string): Promise<unknown> => {
  const response = await fetch(url)
  return response.ok ? response.json() : undefined
}

const goTo = async (href: string): Promise<void> => {
  const { navigateTo } = await import('@player/components/MediaShell/browser')
  await navigateTo(href)
}

/** The kind the endpoints know this item by. */
const kindOf = (item: MediaItem): 'anime' | 'manga' | 'music' | undefined => {
  if (item.kind === 'episode') return 'anime'
  if (item.kind === 'manga') return 'manga'
  return item.kind === 'music' ? 'music' : undefined
}

const idOf = (item: MediaItem): number | undefined => {
  if (item.kind === 'episode') return item.payload.malId
  if (item.kind === 'manga') return Number(item.payload.mangaId)
  return item.kind === 'music' ? item.payload.musicId : undefined
}

const endpoint = (path: 'similar' | 'next', item: MediaItem) => {
  const kind = kindOf(item)
  const id = idOf(item)
  return kind && id
    ? `/api/user/queue/${path}?kind=${kind}&id=${id}`
    : undefined
}

/** Page of the title the item belongs to; songs and trailers have none. */
const titleHref = (item: MediaItem): string | undefined => {
  if (item.kind === 'episode')
    return buildCatalogHref('anime', item.payload.malId, item.subtitle)
  if (item.kind === 'manga')
    return buildCatalogHref('manga', Number(item.payload.mangaId), item.title)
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
  { send = dispatch, fetchJson = getJson, go = goTo }: Deps = {}
): Promise<boolean> => {
  if (onEnd === 'stop') return false
  if (onEnd === 'restart') {
    send({ type: 'next', reason: 'ended', wrap: true })
    return true
  }
  if (onEnd === 'exit') {
    send({ type: 'clear' })
    const href = titleHref(item)
    if (href) await go(href)
    return true
  }
  const ask = async (
    path: 'similar' | 'next',
    toItems: typeof toSimilarItems
  ): Promise<MediaItem[]> => {
    const url = endpoint(path, item)
    if (!url) return []
    try {
      return toItems(item, await fetchJson(url))
    } catch {
      // Nothing to offer is the same as stopping.
      return []
    }
  }
  let items: MediaItem[] = []
  // A song has no season.
  if (onEnd === 'next' && item.kind !== 'music')
    items = await ask('next', toNextItems)
  if (items.length === 0) items = await ask('similar', toSimilarItems)
  if (items.length === 0) return false
  send({ type: 'enqueueMany', items: items.map(markAuto) })
  send({ type: 'next', reason: 'user' })
  return true
}
