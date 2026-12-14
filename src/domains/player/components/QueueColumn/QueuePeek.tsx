/**
 * QueuePeek — live phone stand-in for the queue column.
 *
 * @module domains/player/components/QueueColumn/QueuePeek
 * @remarks Portalled by the shell into the dock's `[data-player-queue-peek]`
 * slot, where the page rendered the same `QueuePeekView` statically. Like
 * the column, the static card stays until the live queue holds the seed.
 */
import { usePlayerStore } from '@player/stores/use-player-store'
import { useMemo } from 'react'
import { getQueueRows } from './helpers'
import { getPeekData } from './peek'
import { useHandOver } from './use-hand-over'
import { QueuePeekView } from './QueuePeekView'

export function QueuePeek() {
  const queue = usePlayerStore((state) => state.queue)
  const rows = useMemo(() => getQueueRows(queue), [queue])
  const isLive = useHandOver(
    '[data-queue-peek-static]',
    rows.upcoming.length > 0
  )
  if (!isLive) return null
  return <QueuePeekView {...getPeekData(rows.upcoming)} />
}
