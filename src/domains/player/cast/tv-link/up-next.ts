/**
 * What the TV says comes after the item playing, by the viewer's playback
 * preferences.
 *
 * @module domains/player/cast/tv-link/up-next
 */
import { waitsForOrder } from '@player/services/order-prompt'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem, PlayerPrefs, QueueState } from '@player/types'
import { enterEpisode, shouldAskStillThere } from '@player/utils/episode-chain'
import { getQueueNeighbours } from '@player/utils/queue-neighbours'
import { nextDetail } from './next-facts'

type Ask = 'order' | 'play' | 'still'

/** Why what follows `current` waits, whatever was played before it. */
export const standingAsk = (
  current: MediaItem,
  queue: QueueState,
  prefs: PlayerPrefs
): 'order' | 'play' | undefined => {
  const { kind } = current
  if (waitsForOrder(current, queue)) return 'order'
  const isAsked = kind !== 'trailer' && !prefs.queue.autoNext.includes(kind)
  return isAsked ? 'play' : undefined
}

const askOf = (
  current: MediaItem,
  queue: QueueState,
  prefs: PlayerPrefs
): Ask | undefined => {
  const standing = standingAsk(current, queue, prefs)
  if (standing) return standing
  const isStillAsked =
    current.kind === 'episode' &&
    shouldAskStillThere(enterEpisode(current.uid), prefs.queue.stillThereAfter)
  return isStillAsked ? 'still' : undefined
}

export const upNext = () => {
  const { queue, prefs } = playerStore.getState()
  const item = getQueueNeighbours(queue).next
  const current = queue.items[queue.playOrder[queue.cursor] ?? '']
  if (!item || !current) return undefined
  const isEpisode = item.kind === 'episode'
  const named = [item.subtitle, item.title].filter(Boolean).join(' · ')
  const ask = askOf(current, queue, prefs)
  return {
    number: isEpisode ? item.payload.number : undefined,
    title: (isEpisode ? item.title : named).slice(0, 200),
    artist: item.subtitle,
    artworkUrl: item.artworkUrl,
    detail: nextDetail(item),
    ...(ask && { ask }),
  }
}
