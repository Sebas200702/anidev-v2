/**
 * QueueColumn — store-connected editable queue, rendered into the page's
 * `[data-player-queue]` slot (and the drawer) by the shell.
 *
 * @module domains/player/components/QueueColumn/QueueColumn
 */
import { usePlayerStore } from '@player/stores/use-player-store'
import { getContextKey } from '@player/services/queue'
import {
  getQueueRemaining,
  getQueueRemainingVersion,
  subscribeQueueRemaining,
} from '@player/utils/queue-window'
import { useLayoutEffect, useMemo, useSyncExternalStore } from 'react'
import { getQueueRows } from './helpers'
import { removeQueuePrerender } from './prerender'
import { QueueColumnView } from './QueueColumnView'
import { useQueueActions } from './use-queue-actions'

const NOUNS = { episode: 'episode', manga: 'chapter', music: 'song' } as const

const getNoun = (kind: string | undefined, count: number): string => {
  const noun = NOUNS[kind as keyof typeof NOUNS] ?? 'item'
  return count === 1 ? noun : `${noun}s`
}

/** Editable queue of the player. */
export function QueueColumn() {
  const queue = usePlayerStore((state) => state.queue)
  const crossfadeSeconds = usePlayerStore(
    (state) => state.prefs.crossfadeSeconds
  )
  const rows = useMemo(() => getQueueRows(queue), [queue])
  const { actions, announcement } = useQueueActions()
  // The static first paint (see `prerender.ts`) gives way once the live rows
  // are there; an empty live queue keeps it up (the page's seed is still being
  // queued by the shell's effects) and drops it after a grace period.
  const upcomingCount = rows.upcoming.length
  useLayoutEffect(() => {
    if (upcomingCount > 0) return removeQueuePrerender(document)
    const timer = setTimeout(() => removeQueuePrerender(document), 1500)
    return () => clearTimeout(timer)
  }, [upcomingCount])
  useSyncExternalStore(
    subscribeQueueRemaining,
    getQueueRemainingVersion,
    getQueueRemainingVersion
  )
  const currentItem = queue.items[queue.playOrder[queue.cursor] ?? '']
  const remaining = getQueueRemaining(
    currentItem ? getContextKey(currentItem) : undefined
  )
  const moreLabel =
    remaining > 0
      ? `Loading more as you watch · ${remaining} more ${getNoun(currentItem?.kind, remaining)}`
      : undefined
  return (
    <QueueColumnView
      {...rows}
      moreLabel={moreLabel}
      crossfadeSeconds={crossfadeSeconds}
      announcement={announcement}
      actions={actions}
    />
  )
}
