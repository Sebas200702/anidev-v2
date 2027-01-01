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
import { Picture } from '@components/picture/Picture'
import {
  useCurrentItem,
  useLoadedDuration,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { CastStage } from '@player/components/CastStage'
import { PipStage } from '@player/components/PipStage'
import { TrailerStage } from '@player/components/TrailerStage'
import { getHiddenFrameClass } from '@player/utils/frame-visibility'
import { useRef } from 'react'
import { BufferingRing } from './BufferingRing'
import { LayerBlockedScrim } from './LayerBlockedScrim'
import { useHasMounted } from './use-has-mounted'
import { useWheelForward } from './wheel-forward'
import { useHasPlayed } from './use-has-played'
import { useLayerFollow } from './use-layer-follow'
import { useLayerTransition } from './use-layer-transition'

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

  useLayerFollow(layerRef, mode, phase, item?.uid)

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
      className={`on-media group/layer data-[mode=docked]:rounded-editorial pointer-events-none fixed top-0 left-0 overflow-hidden data-[mode=docked]:z-10 data-[kind=manga]:data-[mode=docked]:pointer-events-auto data-[mode=mini]:z-31 [&:fullscreen]:h-screen! [&:fullscreen]:w-screen! [&:fullscreen]:transform-none! [&:fullscreen]:rounded-none ${
        isVisible ? '' : 'invisible'
      }`}
    >
      {item?.artworkUrl ? (
        <Picture
          imageUrl={item.artworkUrl}
          alt=""
          loading="eager"
          fetchPriority="auto"
          imageStyles="size-full"
          imgAttrs={{ 'aria-hidden': 'true' }}
        />
      ) : (
        <div aria-hidden="true" className="bg-surface-raised size-full" />
      )}
      {isBlocked ? <LayerBlockedScrim status={status} /> : null}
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
      <PipStage />
      <CastStage />
      <div
        ref={overlayRef}
        data-layer-overlay
        className="pointer-events-none absolute inset-0"
      />
    </div>
  )
}
