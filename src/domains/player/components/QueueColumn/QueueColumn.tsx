/**
 * QueueColumn — store-connected editable queue, rendered into the page's
 * `[data-player-queue]` slot (and the drawer) by the shell.
 *
 * @module domains/player/components/QueueColumn/QueueColumn
 */
import { usePlayerStore } from '@player/stores/use-player-store'
import { useMemo } from 'react'
import { getQueueRows } from './helpers'
import { QueueColumnView } from './QueueColumnView'
import { useQueueActions } from './use-queue-actions'

/** Editable queue of the player. */
export function QueueColumn() {
  const queue = usePlayerStore((state) => state.queue)
  const crossfadeSeconds = usePlayerStore(
    (state) => state.prefs.crossfadeSeconds
  )
  const rows = useMemo(() => getQueueRows(queue), [queue])
  const { actions, announcement } = useQueueActions()
  return (
    <QueueColumnView
      {...rows}
      crossfadeSeconds={crossfadeSeconds}
      announcement={announcement}
      actions={actions}
    />
  )
}
