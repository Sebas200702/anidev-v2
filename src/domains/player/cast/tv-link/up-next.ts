/**
 * What the TV says comes after the item playing.
 *
 * @module domains/player/cast/tv-link/up-next
 */
import { waitsForOrder } from '@player/services/order-prompt'
import { playerStore } from '@player/stores/use-player-store/store'
import { getQueueNeighbours } from '@player/utils/queue-neighbours'

export const upNext = () => {
  const { queue } = playerStore.getState()
  const item = getQueueNeighbours(queue).next
  const current = queue.items[queue.playOrder[queue.cursor] ?? '']
  if (!item || !current) return undefined
  const isEpisode = item.kind === 'episode'
  const named = [item.subtitle, item.title].filter(Boolean).join(' · ')
  return {
    number: isEpisode ? item.payload.number : undefined,
    title: (isEpisode ? item.title : named).slice(0, 200),
    artist: item.subtitle,
    artworkUrl: item.artworkUrl,
    ...(waitsForOrder(current, queue) && { isOrder: true }),
  }
}
