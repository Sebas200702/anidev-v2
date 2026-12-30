/**
 * What played just before the item on and what comes next.
 *
 * @module domains/party/components/RoomNow/neighbours
 */
import type { PartyQueueItem } from '@party/schemas'
import { toPlayerItem } from '@party/utils/to-party-item'
import type { MediaItem } from '@player/types'
import { clientText } from '@shared/i18n/translate/client'

export interface Neighbour {
  uid: string
  label: string
  title: string
  imageUrl?: string
}

const toNeighbour = (item: MediaItem, state: string): Neighbour => ({
  uid: item.uid,
  label:
    item.kind === 'episode'
      ? `E${String(item.payload.number).padStart(2, '0')} · ${state}`
      : state,
  title: item.title,
  imageUrl: item.artworkUrl,
})

export const getNeighbours = (
  items: Record<string, PartyQueueItem>,
  order: readonly string[],
  currentUid: string
): { previous?: Neighbour; next?: Neighbour } => {
  const at = order.indexOf(currentUid)
  if (at < 0) return {}
  const read = (index: number, state: string) => {
    const found = items[order[index] ?? '']
    return found && toNeighbour(toPlayerItem(found), state)
  }
  return {
    previous: read(at - 1, clientText('Played')),
    next: read(at + 1, clientText('Up next')),
  }
}
