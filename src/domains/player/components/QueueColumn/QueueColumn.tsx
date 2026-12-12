/**
 * QueueColumn — store-connected side queue, rendered into the page's
 * `[data-player-queue]` slot by the shell.
 *
 * @module domains/player/components/QueueColumn/QueueColumn
 */
import { dispatch } from '@player/commands'
import { usePlayerStore } from '@player/stores/use-player-store'
import { useMemo } from 'react'
import { getQueueRows } from './helpers'
import { QueueColumnView } from './QueueColumnView'

/** Read-only queue of the player. */
export function QueueColumn() {
  const queue = usePlayerStore((state) => state.queue)
  const rows = useMemo(() => getQueueRows(queue), [queue])
  return (
    <QueueColumnView
      {...rows}
      onSelect={(uid) => dispatch({ type: 'jumpTo', uid })}
    />
  )
}
