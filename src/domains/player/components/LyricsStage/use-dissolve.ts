/**
 * Keeps the previous value on screen while a new one dissolves in.
 *
 * @module domains/player/components/LyricsStage/use-dissolve
 */
import { useEffect, useRef, useState } from 'react'
import { isMotionReduced } from '@utils/reduced-motion'

interface DissolveState<T> {
  key: string
  leaving?: T
}

/** When `key` changes, the previous `value` stays for `durationMs`. */
export const useDissolve = <T>(
  key: string,
  value: T,
  durationMs: number
): T | undefined => {
  const last = useRef(value)
  const [state, setState] = useState<DissolveState<T>>({ key })
  if (state.key !== key) setState({ key, leaving: last.current })
  useEffect(() => {
    last.current = value
  })
  const hasLeaving = state.leaving !== undefined
  // biome-ignore lint/correctness/useExhaustiveDependencies: restarts per key
  useEffect(() => {
    if (!hasLeaving) return
    const done = setTimeout(
      () => setState((now) => ({ ...now, leaving: undefined })),
      durationMs
    )
    return () => clearTimeout(done)
  }, [state.key, hasLeaving])
  return state.leaving
}

/**
 * Fades `element` between two opacities with a script animation: a player
 * page that follows the next track moves this island to the new document,
 * and a move cancels CSS transitions mid-fade.
 */
export const fadeElement = (
  element: HTMLElement | null,
  from: number,
  to: number,
  durationMs: number
) => {
  if (!element?.animate) return
  if (isMotionReduced()) return
  element.animate([{ opacity: from }, { opacity: to }], {
    duration: durationMs,
    easing: 'linear',
    fill: 'forwards',
  })
}
