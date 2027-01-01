/**
 * The position being chosen with the arrows, before the video jumps to it.
 *
 * @module domains/tv/components/TvPlayer/use-scrub
 */
import { playbackControls } from '@player/services/coordinator'
import {
  usePlaybackDuration,
  usePlaybackPosition,
} from '@player/stores/use-player-store'
import { moveScrub, SCRUB_COMMIT_MS } from '@tv/player/scrub'
import { useCallback, useEffect, useRef, useState } from 'react'

export const useScrub = () => {
  const position = usePlaybackPosition()
  const duration = usePlaybackDuration()
  const [target, setTarget] = useState<number | undefined>(undefined)
  const live = useRef({ position, duration, target, repeats: 0 })
  live.current.position = position
  live.current.duration = duration
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const set = (next: number | undefined) => {
    live.current.target = next
    setTarget(next)
  }
  const commit = useCallback(() => {
    clearTimeout(timer.current)
    if (live.current.target !== undefined)
      playbackControls.seek(live.current.target)
    set(undefined)
  }, [])
  const cancel = useCallback(() => {
    clearTimeout(timer.current)
    set(undefined)
  }, [])
  const move = useCallback(
    (direction: -1 | 1, isHeld: boolean) => {
      const state = live.current
      if (state.duration <= 0) return
      state.repeats = isHeld ? state.repeats + 1 : 0
      set(
        moveScrub({
          from: state.target ?? state.position,
          duration: state.duration,
          direction,
          repeats: state.repeats,
        })
      )
      clearTimeout(timer.current)
      timer.current = setTimeout(commit, SCRUB_COMMIT_MS)
    },
    [commit]
  )
  useEffect(() => () => clearTimeout(timer.current), [])

  return {
    position: target ?? position,
    duration,
    target,
    move,
    commit,
    cancel,
  }
}
