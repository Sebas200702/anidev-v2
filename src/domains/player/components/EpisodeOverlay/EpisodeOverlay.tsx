/**
 * EpisodeOverlay — store-connected tickets and cards over the video.
 *
 * @module domains/player/components/EpisodeOverlay/EpisodeOverlay
 * @remarks
 * Portaled into the dock (or into the media layer while fullscreen), above
 * the media layer. Its click surface toggles play and pause, like clicking a
 * video; it is dropped while the layer shows the loading or error scrim so
 * "Retry" stays reachable.
 */
import type { EpisodeDockLinks } from '@player/components/EpisodeDockBar'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { playbackControls } from '@player/services/coordinator'
import { usePlaybackStatus } from '@player/stores/use-player-store'
import { CenterPlay } from './CenterPlay'
import { useCenterPing } from './use-center-ping'
import { createPortal } from 'react-dom'
import { EpisodeOverlayView } from './EpisodeOverlayView'
import { useClickGesture } from './use-click-gesture'
import { useOverlayModel } from './use-overlay-model'

/** Props of {@link EpisodeOverlay}. */
export interface EpisodeOverlayProps {
  /** Dock element, or the layer's overlay slot while fullscreen. */
  target: HTMLElement
  links: EpisodeDockLinks
  isFullscreen?: boolean
}

/** Over-video layer of the docked (or fullscreen) episode. */
export function EpisodeOverlay({
  target,
  links,
  isFullscreen,
}: EpisodeOverlayProps) {
  const status = usePlaybackStatus()
  const { view, onPointer } = useOverlayModel(links)
  const isClickable = status !== 'loading' && status !== 'error'
  const { ping, key } = useCenterPing(status)
  const onClick = useClickGesture(playbackControls.toggle, toggleFullscreen)
  return createPortal(
    <div
      data-player-region
      data-episode-overlay
      onPointerMove={onPointer}
      onPointerDown={onPointer}
      className="pointer-events-none absolute inset-0 z-20"
    >
      {isClickable ? (
        <button
          type="button"
          aria-label="Play or pause"
          onClick={onClick}
          className="focus-visible:outline-focus pointer-events-auto absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4"
        />
      ) : null}
      {isClickable ? (
        <CenterPlay
          isPaused={
            status === 'paused' || status === 'idle' || status === 'ended'
          }
          ping={ping}
          pingKey={key}
          isHidden={view.resumeCard !== undefined}
          onPlay={playbackControls.play}
        />
      ) : null}
      <EpisodeOverlayView {...view} isFullscreen={isFullscreen} />
    </div>,
    target
  )
}
