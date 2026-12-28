/**
 * OwnQueue — the person's own editable queue, connected to the store.
 *
 * @module domains/player/components/QueueColumn/OwnQueue
 */
import { clientText } from '@shared/i18n/translate/client'
import { usePlayerStore } from '@player/stores/use-player-store'
import { getContextKey } from '@player/services/queue'
import {
  getQueueRemaining,
  getQueueRemainingVersion,
  subscribeQueueRemaining,
} from '@player/utils/queue-window'
import { useMemo, useSyncExternalStore } from 'react'
import { getQueueRows } from './helpers'
import { PRERENDER_SELECTOR } from './prerender'
import { useHandOver } from './use-hand-over'
import { QueueColumnView } from './QueueColumnView'
import { useQueueActions } from './use-queue-actions'
import { useSaveAsPlaylist } from './use-save-as-playlist'

const NOUNS = { episode: 'episode', manga: 'chapter', music: 'song' } as const

const getNoun = (kind: string | undefined, count: number): string => {
  const noun = NOUNS[kind as keyof typeof NOUNS] ?? 'item'
  return clientText(count === 1 ? noun : `${noun}s`)
}

/** Editable queue of the player. */
export function OwnQueue() {
  const queue = usePlayerStore((state) => state.queue)
  const crossfadeSeconds = usePlayerStore(
    (state) => state.prefs.crossfadeSeconds
  )
  const rows = useMemo(() => getQueueRows(queue), [queue])
  const { actions, announcement } = useQueueActions()
  const playlist = useSaveAsPlaylist()
  // The page's static column (same view, see `page-queue.ts`) stays until
  // the live queue holds the page's seed.
  const isLive = useHandOver(PRERENDER_SELECTOR, rows.upcoming.length > 0)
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
      ? clientText('Loading more as you watch · {count} more {noun}', {
          count: remaining,
          noun: getNoun(currentItem?.kind, remaining),
        })
      : undefined
  if (!isLive) return null
  return (
    <QueueColumnView
      {...rows}
      moreLabel={moreLabel}
      crossfadeSeconds={crossfadeSeconds}
      announcement={announcement}
      playlist={playlist}
      actions={actions}
    />
  )
}
