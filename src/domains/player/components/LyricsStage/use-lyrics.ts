/**
 * Loads the lyrics of the playing track and asks again while a cut aligns.
 *
 * @module domains/player/components/LyricsStage/use-lyrics
 */
import {
  fetchLyrics,
  MAX_PENDING_RETRIES,
  PENDING_RETRY_MS,
} from '@player/services/lyrics'
import type { LyricsData } from '@player/services/lyrics'
import { useEffect, useRef, useState } from 'react'

/** What the stage shows about the lyrics. */
export interface LyricsState {
  status: 'loading' | 'ready' | 'empty' | 'error'
  data?: LyricsData
}

/** Lyrics of `musicId` (of the cut of `versionId` when known) plus `retry`. */
export const useLyrics = (musicId?: number, versionId?: number) => {
  const [state, setState] = useState<LyricsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const loadedFor = useRef<number | undefined>(undefined)

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` is the manual retry
  useEffect(() => {
    if (musicId === undefined) return
    if (loadedFor.current !== musicId) {
      setState({ status: 'loading' })
    }
    loadedFor.current = musicId
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    let retries = 0
    const load = async () => {
      const result = await fetchLyrics(musicId, versionId, controller.signal)
      if (controller.signal.aborted) return
      setState(result)
      const isPending = result.status === 'ready' && result.data.isPending
      if (isPending && retries++ < MAX_PENDING_RETRIES)
        timer = setTimeout(load, PENDING_RETRY_MS)
    }
    void load()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [musicId, versionId, attempt])

  return {
    ...state,
    retry: () => setAttempt((count) => count + 1),
  }
}
