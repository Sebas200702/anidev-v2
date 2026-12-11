/**
 * React binding for the automatic source fallback of the episode player.
 *
 * @module anime/components/videojs-episode-player/use-source-fallback
 * @remarks
 * Owns which source of the chosen language option plays, which ones failed, and
 * the playback position to resume from after a fallback (a source can die
 * mid-episode; the next one picks up where the viewer was).
 *
 * @see {@link module:anime/components/videojs-episode-player/source-fallback}
 */
import { useCallback, useMemo, useReducer, useRef, useState } from 'react'
import type { EpisodePlaybackSource } from '../episode-player/types'
import { createFailureReporter } from './failure-reporter'
import {
  INITIAL_SOURCE_FALLBACK_STATE,
  resolveActiveSourceId,
  sourceFallbackReducer,
} from './source-fallback'

export interface SourceFallback {
  /** Source to load, or `undefined` when there are no candidates. */
  source: EpisodePlaybackSource | undefined
  /** `true` once every candidate failed. */
  isExhausted: boolean
  /** Position (seconds) the next source resumes from after a fallback. */
  resumeTime: number | undefined
  /** Manual pick from the "Avanzado · Servidor" group. */
  selectSource: (id: number) => void
  /** Reports a fatal error on the active source at `currentTime`. */
  reportFailure: (currentTime: number) => void
  /** Clears failures and selection (language switch). */
  reset: () => void
}

/**
 * @param available - Candidate sources of the chosen language, in order
 */
export const useSourceFallback = (
  available: readonly EpisodePlaybackSource[]
): SourceFallback => {
  const [state, dispatch] = useReducer(
    sourceFallbackReducer,
    INITIAL_SOURCE_FALLBACK_STATE
  )
  const [resumeTime, setResumeTime] = useState<number | undefined>()
  const ids = useMemo(() => available.map(({ id }) => id), [available])
  const activeId = resolveActiveSourceId(state, ids)
  const source = available.find(({ id }) => id === activeId)
  const reportToServer = useRef(createFailureReporter())

  const reportFailure = useCallback(
    (currentTime: number) => {
      if (activeId === null) return
      if (currentTime > 0) setResumeTime(currentTime)
      // Gives up on this source: every user learns about it, once per page.
      if (source) reportToServer.current(source)
      dispatch({ type: 'fail', failedId: activeId, available: ids })
    },
    [activeId, ids, source]
  )
  const selectSource = useCallback(
    (id: number) => dispatch({ type: 'select', id }),
    []
  )
  const reset = useCallback(() => {
    setResumeTime(undefined)
    dispatch({ type: 'reset' })
  }, [])

  return {
    source,
    isExhausted: state.isExhausted,
    resumeTime,
    selectSource,
    reportFailure,
    reset,
  }
}
