/**
 * "Save as playlist" of the queue: state and action for the column.
 *
 * @module domains/player/components/QueueColumn/use-save-as-playlist
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  queueMusicIds,
  saveQueueWithFeedback,
} from '@player/services/queue-playlist'
import { usePlayerStore } from '@player/stores/use-player-store'
import { useCallback, useMemo, useState } from 'react'

type Status = 'idle' | 'saving' | 'saved' | 'failed'

/** The playlist is named after the day it was saved. */
const nameOf = (): string =>
  clientText('Queue · {date}', { date: new Date().toISOString().slice(0, 10) })

export interface SaveAsPlaylist {
  /** The queue has songs to save. */
  canSave: boolean
  status: Status
  onSave: () => void
}

export const useSaveAsPlaylist = (): SaveAsPlaylist => {
  const queue = usePlayerStore((state) => state.queue)
  const [status, setStatus] = useState<Status>('idle')
  const ids = useMemo(
    () => queueMusicIds(queue.items, queue.playOrder),
    [queue.items, queue.playOrder]
  )
  const onSave = useCallback(() => {
    setStatus('saving')
    void saveQueueWithFeedback(nameOf(), ids).then((isSaved) =>
      setStatus(isSaved ? 'saved' : 'failed')
    )
  }, [ids])
  return { canSave: ids.length > 0, status, onSave }
}
