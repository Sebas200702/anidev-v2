/**
 * A queue for each kind of media, for whoever does not want them mixed.
 *
 * @module domains/player/services/queue-families/service
 * @remarks
 * The store holds one queue. Playing another kind puts it aside and brings
 * the one of that kind back; adding another kind goes to the one put aside.
 * They last as long as the page.
 */
import {
  applyCommand,
  createQueueState,
  getCurrentUid,
} from '@player/services/queue'
import type { MediaItem, PlayerCommand, QueueState } from '@player/types'

type Family = MediaItem['kind']

const getItems = (command: PlayerCommand): readonly MediaItem[] => {
  if (command.type === 'enqueueMany') return command.items
  return 'item' in command ? [command.item] : []
}

const getFamily = (queue: QueueState): Family | undefined =>
  queue.items[getCurrentUid(queue) ?? '']?.kind

/** Creates the rule that applies a command without mixing kinds. */
export const createQueueFamilies = () => {
  const aside = new Map<Family, QueueState>()
  const take = (family: Family) => aside.get(family) ?? createQueueState()

  return (queue: QueueState, command: PlayerCommand): QueueState => {
    const current = getFamily(queue)
    const family = getItems(command)[0]?.kind
    if (!family || !current || family === current) {
      return applyCommand(queue, command)
    }
    if (command.type !== 'playNow') {
      aside.set(family, applyCommand(take(family), command))
      return queue
    }
    aside.set(current, queue)
    const next = applyCommand(take(family), command)
    aside.delete(family)
    return { ...next, revision: queue.revision + 1 }
  }
}
