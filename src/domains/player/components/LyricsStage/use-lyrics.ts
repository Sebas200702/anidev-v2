/**
 * Loads the lyrics of the playing track and asks again while a cut aligns.
 *
 * @module domains/player/components/LyricsStage/use-lyrics
 */
import {
  fetchLyrics,
  mergeLyricsData,
  MAX_PENDING_RETRIES,
  PENDING_RETRY_MS,
} from '@player/services/lyrics'
import type { LyricsData } from '@player/services/lyrics'
import { useCallback, useEffect, useRef, useState } from 'react'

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
  const [loadingLangs, setLoadingLangs] = useState<string[]>([])
  const requested = useRef(new Set<string>())

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` is the manual retry
  useEffect(() => {
    if (musicId === undefined) return
    if (loadedFor.current !== musicId) {
      setState({ status: 'loading' })
      setLoadingLangs([])
      requested.current.clear()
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

  /** Asks the API for a machine translation once per language and song. */
  const requestLanguage = useCallback(
    async (code: string) => {
      if (musicId === undefined || requested.current.has(code)) return
      requested.current.add(code)
      setLoadingLangs((current) => [...current, code])
      const result = await fetchLyrics(musicId, versionId, undefined, code)
      if (loadedFor.current === musicId && result.status === 'ready') {
        const { data } = result
        setState((current) =>
          current.data
            ? { status: 'ready', data: mergeLyricsData(current.data, data) }
            : result
        )
      } else requested.current.delete(code)
      setLoadingLangs((current) => current.filter((item) => item !== code))
    },
    [musicId, versionId]
  )

  return {
    ...state,
    loadingLangs,
    requestLanguage,
    retry: () => setAttempt((count) => count + 1),
  }
}
