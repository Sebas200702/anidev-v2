/**
 * "Save as playlist" of the queue: state and action for the column.
 *
 * @module domains/player/components/QueueColumn/use-save-as-playlist
 */
import {
  queueMusicIds,
  saveQueueAsPlaylist,
} from '@player/services/queue-playlist'
import { usePlayerStore } from '@player/stores/use-player-store'
import { useCallback, useMemo, useState } from 'react'

type Status = 'idle' | 'saving' | 'saved' | 'failed'

/** The playlist is named after the day it was saved. */
const nameOf = (): string => `Queue · ${new Date().toISOString().slice(0, 10)}`

export interface SaveAsPlaylist {
  /** The queue has songs to save. */
  canSave: boolean
  status: Status
  /** Live-region text for the result; empty while idle. */
  message: string
  onSave: () => void
}

export const useSaveAsPlaylist = (): SaveAsPlaylist => {
  const queue = usePlayerStore((state) => state.queue)
  const [status, setStatus] = useState<Status>('idle')
  const [message, setMessage] = useState('')
  const ids = useMemo(
    () => queueMusicIds(queue.items, queue.playOrder),
    [queue.items, queue.playOrder]
  )
  const onSave = useCallback(() => {
    setStatus('saving')
    void saveQueueAsPlaylist(nameOf(), ids).then((result) => {
      setStatus(result.ok ? 'saved' : 'failed')
      setMessage(result.ok ? 'Saved as a playlist.' : result.message)
    })
  }, [ids])
  return { canSave: ids.length > 0, status, message, onSave }
}
