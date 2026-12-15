/**
 * Keeps the previous value on screen while a new one dissolves in.
 *
 * @module domains/player/components/LyricsStage/use-dissolve
 */
import { useEffect, useRef, useState } from 'react'

/** What a dissolving view renders. */
export interface Dissolve<T> {
  /** The outgoing value, while it fades out. */
  leaving?: T
  /** The fade is running (leaving at 0, current at 1). */
  isRunning: boolean
}

interface DissolveState<T> {
  key: string
  leaving?: T
  isRunning: boolean
}

/**
 * When `key` changes, the previous `value` stays as `leaving` for
 * `durationMs`; the next frame starts the fade (`isRunning`).
 */
export const useDissolve = <T>(
  key: string,
  value: T,
  durationMs: number
): Dissolve<T> => {
  const last = useRef(value)
  const [state, setState] = useState<DissolveState<T>>({
    key,
    isRunning: false,
  })
  if (state.key !== key)
    setState({ key, leaving: last.current, isRunning: false })
  useEffect(() => {
    last.current = value
  })
  const hasLeaving = state.leaving !== undefined
  // biome-ignore lint/correctness/useExhaustiveDependencies: restarts per key
  useEffect(() => {
    if (!hasLeaving) return
    const frame = requestAnimationFrame(() =>
      setState((now) => ({ ...now, isRunning: true }))
    )
    const done = setTimeout(
      () =>
        setState((now) => ({ ...now, leaving: undefined, isRunning: false })),
      durationMs
    )
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(done)
    }
  }, [state.key, hasLeaving])
  return { leaving: state.leaving, isRunning: state.isRunning }
}
