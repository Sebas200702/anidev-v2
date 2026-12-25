/**
 * "Add to queue" with its toast and Undo.
 *
 * @module domains/player/commands/add-with-feedback
 * @remarks
 * Undo takes out the entries this add created, unless one is already playing.
 * In a room the add goes through the room, which has not answered yet: the
 * caller's line is shown and nothing is offered to undo.
 */
import { toast } from '@components/toaster'
import { getCurrentUid } from '@player/services/queue'
import { isInRoom } from '@player/services/room-state'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { countNoun, nounFor } from '@player/utils/media-noun'
import { addToQueue } from './add-to-queue'
import { dispatch } from './dispatch'

export interface AddFeedbackOptions {
  /** Name of a single item; its title otherwise. */
  label?: string
  /** The line inside a room, from how many items were new. */
  roomText: (count: number) => string
}

const getLabel = (item: MediaItem): string => {
  if (item.kind === 'episode')
    return `${item.subtitle} · Episode ${item.payload.number}`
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

/** @returns How many of `items` were not queued yet */
export const addWithFeedback = (
  items: readonly MediaItem[],
  { label, roomText }: AddFeedbackOptions
): number => {
  if (items.length === 0) return 0
  const known = new Set(playerStore.getState().queue.order)
  const count = addToQueue(items)
  const single = items.length === 1 ? label : undefined
  if (isInRoom()) {
    toast({ kind: count > 0 ? 'added' : 'info', title: roomText(count) })
    return count
  }
  if (count === 0) {
    toast({
      kind: 'info',
      title: 'Already in the queue',
      detail: items.length === 1 ? (label ?? items[0]?.title) : undefined,
    })
    return count
  }
  const { queue } = playerStore.getState()
  const added = queue.order.filter((uid) => !known.has(uid))
  const first = queue.items[added[0] ?? ''] ?? (items[0] as MediaItem)
  const what =
    count === 1 ? (single ?? getLabel(first)) : countNoun(count, nounFor(items))
  const undo = () => {
    for (const uid of removable(added)) dispatch({ type: 'remove', uid })
  }
  toast({
    kind: 'added',
    title: `${what} added to the queue`,
    image: first.artworkUrl,
    action:
      removable(added).length > 0 ? { label: 'Undo', run: undo } : undefined,
  })
  return count
}
