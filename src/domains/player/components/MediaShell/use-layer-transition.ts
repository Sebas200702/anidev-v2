/**
 * React binding of the layer's fade-snap-fade timeline.
 *
 * @module domains/player/components/MediaShell/use-layer-transition
 */
import type { LayerMode } from '@player/types'
import { useEffect, useRef, useState } from 'react'
import {
  createLayerTransition,
  type LayerTransition,
  type LayerTransitionState,
} from './layer-transition'

const isReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Mode the layer shows and its phase, lagging behind the store's `mode`. */
export const useLayerTransition = (mode: LayerMode): LayerTransitionState => {
  const [state, setState] = useState<LayerTransitionState>({
    shown: mode,
    phase: 'steady',
  })
  const machine = useRef<LayerTransition | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: created once; later modes go through `request`
  useEffect(() => {
    const created = createLayerTransition({
      initial: mode,
      isReducedMotion,
      onChange: setState,
    })
    machine.current = created
    return created.dispose
  }, [])
  useEffect(() => {
    machine.current?.request(mode)
  }, [mode])
  return state
}
