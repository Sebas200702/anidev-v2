/**
 * Transient play/pause feedback over the video.
 *
 * @module domains/player/components/EpisodeOverlay/use-center-ping
 * @remarks
 * Only a real flip between `playing` and `paused` pings; loading, errors and
 * the first render never do. The ping clears itself after its animation.
 */
import type { PlaybackStatus } from '@player/types'
import { useEffect, useRef, useState } from 'react'

/** Glyph the ping shows: what the viewer just did. */
export type Ping = 'play' | 'pause'

/** Length of the ping animation, in ms. */
export const PING_MS = 570

/** Ping for a status change, or `undefined` when it is not a play/pause flip. */
export const getPing = (
  previous: PlaybackStatus,
  next: PlaybackStatus
): Ping | undefined => {
  if (previous === 'playing' && next === 'paused') return 'pause'
  if (previous === 'paused' && next === 'playing') return 'play'
  return undefined
}

/** Current ping (`key` restarts the animation on each flip). */
export const useCenterPing = (
  status: PlaybackStatus
): { ping?: Ping; key: number } => {
  const previous = useRef(status)
  const [state, setState] = useState<{ ping?: Ping; key: number }>({ key: 0 })
  useEffect(() => {
    const ping = getPing(previous.current, status)
    previous.current = status
    if (!ping) return
    setState((current) => ({ ping, key: current.key + 1 }))
    const timer = setTimeout(
      () => setState((current) => ({ key: current.key })),
      PING_MS
    )
    return () => clearTimeout(timer)
  }, [status])
  return state
}
