/**
 * "Play this song and everything after it" for a list of songs.
 *
 * @module domains/player/commands/play-music-list
 * @remarks
 * Playlists, the themes list of an anime and any other ordered list of songs
 * start the clicked track and queue the ones that follow it (auto origin, so
 * playing something else drops them). The queue holds one page of
 * {@link QUEUE_PAGE_SIZE} songs; the rest waits here and the next page is
 * queued when the auto songs left drop to {@link QUEUE_LOW_WATER}.
 */
import { markAuto } from '@player/services/queue'
import { isInRoom } from '@player/services/room-state'
import { playerStore } from '@player/stores/use-player-store/store'
import { createMusicItem, type MusicItemInput } from '@player/utils/music-item'
import { QUEUE_LOW_WATER, QUEUE_PAGE_SIZE } from '@player/utils/queue-window'
import type { MediaItem, QueueState } from '@player/types'
import { dispatch } from './dispatch'
import { playMusic } from './play-music'
import { afterQueueAnswer } from './prepare-to-play'

let waiting: MediaItem[] = []
let unsubscribe: (() => void) | undefined

const countAutoSongs = ({ items, playOrder, cursor }: QueueState): number =>
  playOrder
    .slice(cursor + 1)
    .filter(
      (uid) => items[uid]?.origin === 'auto' && items[uid]?.kind === 'music'
    ).length

/** Queues `songs` right after the current track, keeping their order. */
const queueAfterCurrent = (songs: MediaItem[]): void => {
  if (songs.length === 0) return
  const { playOrder, cursor } = playerStore.getState().queue
  const items = songs.map(markAuto)
  if (playOrder.length <= cursor + 1 || isInRoom()) {
    dispatch({ type: 'enqueueMany', items })
    return
  }
  for (const item of items.reverse()) dispatch({ type: 'playNext', item })
}

const topUp = (state: { queue: QueueState }): void => {
  if (waiting.length === 0) {
    unsubscribe?.()
    return
  }
  if (countAutoSongs(state.queue) > QUEUE_LOW_WATER) return
  const page = waiting.slice(0, QUEUE_PAGE_SIZE)
  waiting = waiting.slice(QUEUE_PAGE_SIZE)
  dispatch({ type: 'enqueueMany', items: page.map(markAuto) })
}

/**
 * Queues `inputs` (the songs after the one that just started) as auto items.
 *
 * @remarks Songs already queued are skipped; one page is queued now and the
 * rest as the queue drains.
 */
const queueNow = (inputs: readonly MusicItemInput[]): void => {
  unsubscribe?.()
  waiting = []
  const { items, order } = playerStore.getState().queue
  const known = new Set(order.map((uid) => items[uid]?.resourceId))
  const following = inputs
    .map(createMusicItem)
    .filter(
      (item): item is MediaItem =>
        item !== undefined &&
        !known.has(item.resourceId) &&
        known.add(item.resourceId) !== undefined
    )
  queueAfterCurrent(following.slice(0, QUEUE_PAGE_SIZE))
  waiting = following.slice(QUEUE_PAGE_SIZE)
  if (waiting.length > 0) unsubscribe = playerStore.subscribe(topUp)
}

/** As {@link queueNow}, once a question about the queue got its yes. */
export const queueMusicFollowing = (inputs: readonly MusicItemInput[]): void =>
  afterQueueAnswer(() => queueNow(inputs))

/**
 * Plays `inputs[startIndex]` and queues the songs after it.
 *
 * @returns `false` when the start entry is not a playable track
 */
export const playMusicList = (
  inputs: readonly MusicItemInput[],
  startIndex = 0
): boolean => {
  const start = inputs[startIndex]
  if (!start || !playMusic(start)) return false
  queueMusicFollowing(inputs.slice(startIndex + 1))
  return true
}
