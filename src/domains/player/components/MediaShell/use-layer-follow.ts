/**
 * useLayerFollow — keeps the media layer pinned over its target rect.
 *
 * @module domains/player/components/MediaShell/use-layer-follow
 * @remarks
 * Configures the shared layer sync with the target for the shown mode, holds
 * the layer while it fades out, and re-syncs on target resize, scroll, window
 * resize, visual viewport changes and fullscreen changes.
 */
import { useEffect } from 'react'
import {
  configureLayer,
  holdLayer,
  releaseLayer,
  requestLayerSync,
} from './layer-sync'

/** First element matching `selector` that is rendered (the mobile bar's hides the card's). */
const findVisible = (selector: string): HTMLElement | null =>
  [...document.querySelectorAll<HTMLElement>(selector)].find(
    (element) => element.getClientRects().length > 0
  ) ?? null

const findTarget = (mode: string): HTMLElement | null => {
  if (mode === 'docked') return document.querySelector('[data-player-dock]')
  if (mode === 'mini') return findVisible('[data-mini-media]')
  return null
}

/**
 * Wires the layer element to follow the target of `mode`.
 *
 * @param layerRef - The fixed layer element.
 * @param mode - The layer mode currently shown.
 * @param phase - The layer transition phase.
 * @param itemUid - The current item's uid; re-observes the target on change.
 */
export function useLayerFollow(
  layerRef: React.RefObject<HTMLDivElement | null>,
  mode: string,
  phase: string,
  itemUid: string | undefined
): void {
  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    configureLayer(
      layer,
      () => findTarget(mode),
      () => mode === 'docked'
    )
  }, [layerRef, mode])

  // While fading out the layer stays pinned; it follows its new target only
  // once invisible (snapping), so no intermediate box is ever on screen.
  useEffect(() => {
    if (phase === 'fading-out') holdLayer()
    else releaseLayer()
  }, [phase])

  // The dock changes size when its artwork or the page layout settles.
  // biome-ignore lint/correctness/useExhaustiveDependencies: itemUid is not read in the effect; it re-runs the observer when the item changes because the dock target is re-rendered with new artwork
  useEffect(() => {
    const target = findTarget(mode)
    if (!target) return
    const observer = new ResizeObserver(() => requestLayerSync())
    observer.observe(target)
    return () => observer.disconnect()
  }, [mode, itemUid])

  useEffect(() => {
    const sync = () => requestLayerSync()
    document.addEventListener('scroll', sync, { capture: true, passive: true })
    window.addEventListener('resize', sync)
    document.addEventListener('fullscreenchange', sync)
    // Mobile browser chrome collapsing and pinch-zoom move the visual
    // viewport without a window resize or an element scroll.
    const viewport = window.visualViewport
    viewport?.addEventListener('resize', sync)
    viewport?.addEventListener('scroll', sync)
    return () => {
      viewport?.removeEventListener('resize', sync)
      viewport?.removeEventListener('scroll', sync)
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('scroll', sync, { capture: true })
      window.removeEventListener('resize', sync)
    }
  }, [])
}
