/**
 * "Add to queue" with its toast and Undo.
 *
 * @module domains/player/commands/add-with-feedback
 * @remarks
 * Undo takes out the entries this add created, unless one is already playing.
 * In a room the add goes through the room and the toast waits for its answer
 * (see `add-to-room.ts`).
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast } from '@components/toaster'
import { getCurrentUid } from '@player/services/queue'
import { roomSessionStore } from '@player/services/room-state'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { countNoun, nounFor } from '@player/utils/media-noun'
import { addToQueue } from './add-to-queue'
import { addToRoom, freshOf } from './add-to-room'
import { dispatch } from './dispatch'

export interface AddFeedbackOptions {
  /** Name of a single item; its title otherwise. */
  label?: string
}

const getLabel = (item: MediaItem): string => {
  if (item.kind === 'episode')
    return clientText('{title} · Episode {number}', {
      title: item.subtitle ?? '',
      number: item.payload.number,
    })
  if (item.kind === 'manga' && item.subtitle)
    return `${item.title} · ${item.subtitle}`
  return item.title
}

/** The added entries that are not on right now. */
const removable = (uids: readonly string[]): string[] => {
  const { queue, playback } = playerStore.getState()
  const current = getCurrentUid(queue)
  const isResting = playback.status === 'paused' || playback.status === 'idle'
  return uids.filter(
    (uid) => queue.items[uid] && (uid !== current || isResting)
  )
}

const sayQueued = (items: readonly MediaItem[], label?: string) =>
  toast({
    kind: 'info',
    title: clientText('Already in the queue'),
    detail: items.length === 1 ? (label ?? items[0]?.title) : undefined,
  })

const nameAdded = (
  count: number,
  first: MediaItem,
  items: readonly MediaItem[],
  label?: string
) => {
  if (count !== 1) return countNoun(count, nounFor(items))
  return (items.length === 1 ? label : undefined) ?? getLabel(first)
}

/** @returns How many of `items` were not queued yet */
export const addWithFeedback = (
  items: readonly MediaItem[],
  { label }: AddFeedbackOptions = {}
): number => {
  if (items.length === 0) return 0
  const { room } = roomSessionStore.getState()
  if (room) {
    const fresh = freshOf(items)
    const [first] = fresh
    if (!first) sayQueued(items, label)
    else
      void addToRoom(
        room,
        fresh,
        nameAdded(fresh.length, first, items, label),
        (rest) => addWithFeedback(rest, { label })
      )
    return fresh.length
  }
  const known = new Set(playerStore.getState().queue.order)
  const count = addToQueue(items)
  if (count === 0) {
    sayQueued(items, label)
    return count
  }
  const { queue } = playerStore.getState()
  const added = queue.order.filter((uid) => !known.has(uid))
  const first = queue.items[added[0] ?? ''] ?? (items[0] as MediaItem)
  const what = nameAdded(count, first, items, label)
  const undo = () => {
    for (const uid of removable(added)) dispatch({ type: 'remove', uid })
  }
  toast({
    kind: 'added',
    title: clientText('{what} added to the queue', { what }),
    image: first.artworkUrl,
    action:
      removable(added).length > 0
        ? { label: clientText('Undo'), run: undo }
        : undefined,
  })
  return count
}
