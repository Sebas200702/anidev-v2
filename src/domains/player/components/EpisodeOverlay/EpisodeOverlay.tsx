/**
 * EpisodeOverlay — store-connected tickets and cards over the video.
 *
 * @module domains/player/components/EpisodeOverlay/EpisodeOverlay
 * @remarks
 * Portaled into the dock (or into the media layer while fullscreen), above
 * the media layer. Its click surface toggles play and pause, like clicking a
 * video; it is dropped while the layer shows the loading or error scrim so
 * "Retry" stays reachable, while the video plays elsewhere (its stage has the
 * way back), and on a fullscreen touch screen, where a tap shows the controls
 * instead.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { EpisodeDockLinks } from '@player/components/EpisodeDockBar'
import { useIsPictureAway } from '@player/components/PictureAway'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { useIsTouch } from '@player/components/TouchControls'
import { useRoomSession } from '@player/services/room-session'
import { isInRoom } from '@player/services/room-state'
import { playbackControls } from '@player/services/coordinator'
import { usePlaybackStatus } from '@player/stores/use-player-store'
import { QueueEndNotice } from '@player/components/QueueEndNotice'
import { CenterPlay } from './CenterPlay'
import { playerStore } from '@player/stores/use-player-store/store'
import { type MouseEvent, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { EpisodeOverlayView } from './EpisodeOverlayView'
import { createHoldFast } from './hold-fast'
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
  const isTouch = useIsTouch()
  const isWaiting = useRoomSession((state) => state.isWaiting)
  // Fullscreen on touch: TouchControls owns the taps and the center button.
  const isTouchFullscreen = isTouch && isFullscreen === true
  const isPictureAway = useIsPictureAway()
  const isClickable =
    !isTouchFullscreen &&
    !isPictureAway &&
    status !== 'loading' &&
    status !== 'error'
  const onGesture = useClickGesture(playbackControls.toggle, toggleFullscreen)
  const hold = useMemo(
    () =>
      createHoldFast({
        // Holding would speed everyone up.
        isEnabled: () =>
          !isInRoom() && playerStore.getState().prefs.controls.isHoldFast,
        getRate: () => playerStore.getState().playback.rate,
        setRate: playbackControls.setRate,
      }),
    []
  )
  useEffect(() => () => hold.release(), [hold])
  const onClick = (event: MouseEvent) => {
    if (!hold.takeClick()) onGesture(event)
  }
  // Those taps land outside this layer, but still bring the skip ticket back.
  useEffect(() => {
    if (!isTouchFullscreen) return
    target.addEventListener('pointerdown', onPointer)
    return () => target.removeEventListener('pointerdown', onPointer)
  }, [isTouchFullscreen, target, onPointer])
  return createPortal(
    <div
      data-player-region
      data-episode-overlay
      onPointerMove={onPointer}
      onPointerDown={onPointer}
      onFocus={onPointer}
      className="pointer-events-none absolute inset-0 z-20"
    >
      {isClickable ? (
        <button
          type="button"
          aria-label={clientText('Play or pause')}
          onClick={onClick}
          onPointerDown={(event) => event.button === 0 && hold.press()}
          onPointerUp={hold.release}
          onPointerLeave={hold.release}
          onPointerCancel={hold.release}
          className="focus-visible:outline-focus pointer-events-auto absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4"
        />
      ) : null}
      {isClickable ? (
        <CenterPlay
          isPaused={
            status === 'paused' || status === 'idle' || status === 'ended'
          }
          isHidden={view.resumeCard !== undefined || isWaiting}
          onToggle={playbackControls.toggle}
        />
      ) : null}
      <EpisodeOverlayView {...view} isFullscreen={isFullscreen} />
      <div
        className={`pointer-events-none absolute right-4 max-sm:right-2 max-sm:left-2 ${
          isFullscreen ? 'bottom-[88px]' : 'bottom-4'
        } flex justify-end`}
      >
        <QueueEndNotice kind="episode" />
      </div>
    </div>,
    target
  )
}
