/**
 * React binding of the layer's fade-snap-fade timeline.
 *
 * @module domains/player/components/MediaShell/use-layer-transition
 */
import { playerStore } from '@player/stores/use-player-store/store'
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
  // Route swap: hide a docked layer now; once the new page ran its dock scan
  // re-send the store's mode (it may be unchanged, e.g. dock to dock).
  useEffect(() => {
    let settle: ReturnType<typeof setTimeout> | undefined
    const onLeave = () => machine.current?.leave()
    const onLoad = () => {
      clearTimeout(settle)
      settle = setTimeout(
        () => machine.current?.request(playerStore.getState().ui.layerMode),
        0
      )
    }
    document.addEventListener('astro:before-swap', onLeave)
    document.addEventListener('astro:page-load', onLoad)
    return () => {
      clearTimeout(settle)
      document.removeEventListener('astro:before-swap', onLeave)
      document.removeEventListener('astro:page-load', onLoad)
    }
  }, [])
  return state
}
