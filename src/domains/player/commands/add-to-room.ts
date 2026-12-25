/**
 * "Add to queue" inside a room: the toast says what the room answered.
 *
 * @module domains/player/commands/add-to-room
 */
import { toast } from '@components/toaster'
import { type PlayerRoom, roomSessionStore } from '@player/services/room-state'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'

/** What the room does not have yet (all of it when repeats are allowed). */
export const freshOf = (items: readonly MediaItem[]): MediaItem[] => {
  const { queue, prefs } = playerStore.getState()
  if (prefs.queue.allowRepeats) return [...items]
  const seen = new Set(queue.order.map((uid) => queue.items[uid]?.resourceId))
  return items.filter(({ resourceId }) => {
    const isNew = !seen.has(resourceId)
    seen.add(resourceId)
    return isNew
  })
}

/** @param what - How to name `items` in the toast */
export const addToRoom = async (
  room: PlayerRoom,
  items: readonly MediaItem[],
  what: string,
  retry: (rest: readonly MediaItem[]) => void
): Promise<void> => {
  const isNext = playerStore.getState().prefs.queue.addAs === 'next'
  const { outcome, undo } = await room.add(items, isNext)
  if (outcome === 'added') {
    toast({
      kind: 'added',
      title: `${what} added to the queue`,
      image: items[0]?.artworkUrl,
      action: undo && { label: 'Undo', run: undo },
    })
  } else if (outcome === 'asked') {
    toast({ kind: 'info', title: `Asked to add ${what}` })
  } else if (outcome === 'blocked') {
    toast({ kind: 'info', title: 'You cannot add to this room’s queue' })
  } else {
    const run = () => {
      if (roomSessionStore.getState().room !== room) return
      const { items: queued } = playerStore.getState().queue
      retry(items.filter(({ uid }) => !queued[uid]))
    }
    toast({
      id: 'party-reach',
      kind: 'error',
      title: 'Could not reach the room',
      action: { label: 'Retry', run },
    })
  }
}
