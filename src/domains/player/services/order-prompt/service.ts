/**
 * Asks before leaving the viewer's queue for the order of a series.
 *
 * @module domains/player/services/order-prompt/service
 * @remarks
 * What the viewer queued plays by itself; once it is done, the automatic row
 * waits for them. Inside one series it just goes on.
 */
import { dismissToast, toast } from '@components/toaster'
import { clientText } from '@shared/i18n/translate/client'
import { isInAutoRow } from '@player/services/queue'
import type { PlayerState } from '@player/stores/use-player-store'
import type { MediaItem, QueueState } from '@player/types'

const TOAST_ID = 'player-order'

const seriesOf = (item: MediaItem) => {
  if (item.kind === 'episode') return `anime:${item.payload.malId}`
  if (item.kind === 'manga') return `manga:${item.payload.mangaId}`
  return item.uid
}

const upNext = ({ items, playOrder, cursor }: QueueState) =>
  items[playOrder[cursor + 1] ?? '']

/** Whether what follows `item` is the order of something else. */
export const waitsForOrder = (item: MediaItem, queue: QueueState): boolean => {
  const next = upNext(queue)
  if (queue.repeat === 'one' || !next || !isInAutoRow(next)) return false
  return seriesOf(next) !== seriesOf(item)
}

/** What the question reads and does on the player. */
export interface OrderContext {
  store: {
    getState(): { queue: QueueState }
    subscribe(listener: (state: PlayerState) => void): () => void
  }
  send(command: { type: 'next'; reason: 'ended' }): void
}

/** Shows the question until the viewer answers or plays something else. */
export const offerOrder = (ctx: OrderContext, item: MediaItem): void => {
  const { queue } = ctx.store.getState()
  const next = upNext(queue)
  if (!next || !waitsForOrder(item, queue)) return
  toast({
    id: TOAST_ID,
    kind: 'working',
    icon: 'info',
    title: clientText('Your queue is done'),
    detail: [next.subtitle, next.title].filter(Boolean).join(' · '),
    image: next.artworkUrl,
    action: {
      label: clientText('Continue in order'),
      run: () => ctx.send({ type: 'next', reason: 'ended' }),
    },
  })
  const stop = ctx.store.subscribe(({ playback }) => {
    if (playback.uid === item.uid && playback.status === 'ended') return
    dismissToast(TOAST_ID)
    stop()
  })
}
