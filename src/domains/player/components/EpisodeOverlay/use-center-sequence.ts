/**
 * React binding of {@link createCenterSequence}.
 *
 * @module domains/player/components/EpisodeOverlay/use-center-sequence
 */
import { useEffect, useRef, useState } from 'react'
import {
  type CenterPhase,
  type CenterSequence,
  createCenterSequence,
} from './center-sequence'

/** Current phase of the centered button for `isPaused`. */
export const useCenterSequence = (isPaused: boolean): CenterPhase => {
  const [phase, setPhase] = useState<CenterPhase>(
    isPaused ? 'visible' : 'hidden'
  )
  const sequence = useRef<CenterSequence | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: created once; later flips go through setPaused below
  useEffect(() => {
    sequence.current = createCenterSequence(isPaused, setPhase)
    return () => sequence.current?.dispose()
  }, [])
  useEffect(() => sequence.current?.setPaused(isPaused), [isPaused])
  return phase
}
