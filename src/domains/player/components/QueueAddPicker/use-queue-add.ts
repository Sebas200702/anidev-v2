/**
 * Answers the add-to-queue buttons of the page.
 *
 * @module domains/player/components/QueueAddPicker/use-queue-add
 * @remarks
 * Songs, episodes and chapters are queued at once and confirmed by a
 * toast; an anime or a manga becomes the picker's request.
 */
import {
  QUEUE_ADD_EVENT,
  type QueueAddEvent,
  takeHeldQueueAdd,
} from '@components/queue-add-button/events'
import type {
  AnimeQueueAdd,
  MangaQueueAdd,
  QueueAddRequest,
} from '@components/queue-add-button/request'
import { useCallback, useEffect, useState } from 'react'
import { addRequestNow } from './direct-add'

/** State and actions of the add-to-queue host. */
export interface QueueAddState {
  /** Anime or manga the picker asks about; `null` when closed. */
  request: AnimeQueueAdd | MangaQueueAdd | null
  closePicker: () => void
}

/** Listens for {@link QUEUE_ADD_EVENT} while the shell is mounted. */
export const useQueueAdd = (): QueueAddState => {
  const [request, setRequest] = useState<QueueAddState['request']>(null)
  const closePicker = useCallback(() => setRequest(null), [])
  useEffect(() => {
    const handle = (detail: QueueAddRequest) => {
      if (detail.kind === 'anime' || detail.kind === 'manga') {
        setRequest(detail)
        return
      }
      addRequestNow(detail)
    }
    const onAdd = (event: Event) => {
      event.preventDefault()
      handle((event as QueueAddEvent).detail)
    }
    window.addEventListener(QUEUE_ADD_EVENT, onAdd)
    // A press made while the shell was still hydrating.
    const held = takeHeldQueueAdd()
    if (held) handle(held)
    return () => window.removeEventListener(QUEUE_ADD_EVENT, onAdd)
  }, [])
  return { request, closePicker }
}
