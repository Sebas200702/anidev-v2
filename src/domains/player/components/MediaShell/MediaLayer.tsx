/**
 * MediaLayer — the single overlay that holds every engine surface.
 *
 * @module domains/player/components/MediaShell/MediaLayer
 * @remarks
 * A fixed layer moved over the dock (or the mini-player's media area) by
 * transform and size. Engines attach their media elements to the inner
 * `data-engine-surface` element once and never move them. While loading or
 * failing it shows the item's artwork behind a dark scrim, never an empty
 * frame.
 */
import { playbackControls } from '@player/services/coordinator'
import {
  useCurrentItem,
  useLoadedDuration,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { CastStage } from '@player/components/CastStage'
import { TrailerStage } from '@player/components/TrailerStage'
import { getHiddenFrameClass } from '@player/utils/frame-visibility'
import { useEffect, useRef } from 'react'
import { BufferingRing } from './BufferingRing'
import { LoadingSpinner } from './LoadingSpinner'
import {
  configureLayer,
  holdLayer,
  releaseLayer,
  requestLayerSync,
} from './layer-sync'
import { useHasMounted } from './use-has-mounted'
import { useWheelForward } from './wheel-forward'
import { useHasPlayed } from './use-has-played'
import { useLayerTransition } from './use-layer-transition'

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

/** Props of {@link MediaLayer}. */
export interface MediaLayerProps {
  /** Receives the element engines attach their media elements to. */
  surfaceRef: React.RefObject<HTMLDivElement | null>
  /** Receives the slot for controls that must live inside the layer. */
  overlayRef: React.RefObject<HTMLDivElement | null>
}

/** Fixed overlay that follows its target rect. */
export function MediaLayer({
  surfaceRef,
  overlayRef,
}: Readonly<MediaLayerProps>) {
  const layerRef = useRef<HTMLDivElement>(null)
  const requestedMode = usePlayerStore((state) => state.ui.layerMode)
  const { shown: mode, phase } = useLayerTransition(requestedMode)
  const hasMounted = useHasMounted()
  const currentItem = useCurrentItem()
  const currentStatus = usePlaybackStatus()
  const duration = useLoadedDuration()
  const item = hasMounted ? currentItem : undefined
  const status = hasMounted ? currentStatus : 'idle'
  useWheelForward(layerRef)
  const hasPlayed = useHasPlayed(item?.uid, status, surfaceRef)
  const isManga = item?.kind === 'manga'
  const isVisible = mode !== 'hidden' && item !== undefined

  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    configureLayer(
      layer,
      () => findTarget(mode),
      () => mode === 'docked'
    )
  }, [mode])

  // While fading out the layer stays pinned; it follows its new target only
  // once invisible (snapping), so no intermediate box is ever on screen.
  useEffect(() => {
    if (phase === 'fading-out') holdLayer()
    else releaseLayer()
  }, [phase])

  // The dock changes size when its artwork or the page layout settles.
  // biome-ignore lint/correctness/useExhaustiveDependencies: item?.uid is not read in the effect; it re-runs the observer when the item changes because the dock target is re-rendered with new artwork
  useEffect(() => {
    const target = findTarget(mode)
    if (!target) return
    const observer = new ResizeObserver(() => requestLayerSync())
    observer.observe(target)
    return () => observer.disconnect()
  }, [mode, item?.uid])

  useEffect(() => {
    const sync = () => requestLayerSync()
    document.addEventListener('scroll', sync, { capture: true, passive: true })
    window.addEventListener('resize', sync)
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('scroll', sync, { capture: true })
      window.removeEventListener('resize', sync)
    }
  }, [])

  const isTrailer = item?.kind === 'trailer'
  const isBlocked = !isTrailer && (status === 'loading' || status === 'error')
  return (
    <div
      ref={layerRef}
      data-media-layer
      data-player-region
      data-mode={mode}
      data-phase={phase}
      data-kind={item?.kind}
      className={`group/layer pointer-events-none fixed top-0 left-0 overflow-hidden data-[mode=docked]:z-10 data-[mode=docked]:rounded-editorial data-[kind=manga]:data-[mode=docked]:pointer-events-auto [&:fullscreen]:h-screen! [&:fullscreen]:w-screen! [&:fullscreen]:transform-none! [&:fullscreen]:rounded-none data-[mode=mini]:z-31 ${
        isVisible ? '' : 'invisible'
      }`}
    >
      {item?.artworkUrl ? (
        <img
          src={item.artworkUrl}
          alt=""
          aria-hidden="true"
          className="size-full object-cover"
        />
      ) : (
        <div aria-hidden="true" className="bg-surface-raised size-full" />
      )}
      {isBlocked ? (
        <div className="bg-surface/70 absolute inset-0 grid place-items-center backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3">
            {status === 'loading' ? <LoadingSpinner /> : null}
            <output className="block font-label text-xs tracking-[0.16em] text-neutral-50 uppercase">
              {status === 'loading' ? 'Loading…' : "Couldn't play"}
            </output>
            {status === 'error' ? (
              <button
                type="button"
                onClick={playbackControls.retry}
                className="font-label focus-visible:outline-focus rounded-editorial shadow-hard-sm text-surface pointer-events-auto h-9 cursor-pointer border-2 border-neutral-50 bg-neutral-50 px-4 text-xs tracking-[0.16em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Retry
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      <div
        ref={surfaceRef}
        data-engine-surface
        aria-hidden={isManga ? undefined : 'true'}
        className={`absolute inset-0 ${isTrailer ? '' : '[&_iframe]:invisible'} ${getHiddenFrameClass(
          item?.kind,
          status,
          duration,
          hasPlayed
        )}`}
      />
      <BufferingRing kind={item?.kind} />
      <TrailerStage />
      <CastStage />
      <div
        ref={overlayRef}
        data-layer-overlay
        className="pointer-events-none absolute inset-0"
      />
    </div>
  )
}
