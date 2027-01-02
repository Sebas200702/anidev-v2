/**
 * MusicVideoSurface — the click surface over a music video.
 *
 * @module domains/player/components/MusicVideoSurface/MusicVideoSurface
 * @remarks The media layer lets presses through to the page, so without it
 * a click on a music video did nothing. As on an episode, a click toggles
 * playback and a double click toggles fullscreen.
 */
import { clientText } from '@shared/i18n/translate/client'
import { useClickGesture } from '@player/components/EpisodeOverlay/use-click-gesture'
import { toggleFullscreen } from '@player/components/MediaShell/browser'
import { useIsPictureAway } from '@player/components/PictureAway'
import { useIsTouch } from '@player/components/TouchControls'
import { useMusicSession } from '@player/engines/audio/session'
import { playbackControls } from '@player/services/coordinator'
import { createPortal } from 'react-dom'
import { MusicBufferingOverlay, isMusicBusy } from './MusicBufferingOverlay'

/** Play-or-pause button covering the picture, portalled into `target`. */
export function MusicVideoSurface({
  target,
  isFullscreen,
}: Readonly<{ target: HTMLElement; isFullscreen?: boolean }>) {
  const isTouch = useIsTouch()
  const isBusy = useMusicSession(isMusicBusy)
  const onClick = useClickGesture(playbackControls.toggle, toggleFullscreen)
  const isPictureAway = useIsPictureAway()
  // On a TV the cast stage owns the picture and its way back.
  if (isPictureAway) return null
  // Fullscreen on touch: TouchControls owns the taps and never pauses.
  if (isFullscreen && isTouch) return null
  return createPortal(
    <>
      <button
        type="button"
        data-player-region
        aria-label={clientText('Play or pause')}
        onClick={onClick}
        className="focus-visible:outline-focus pointer-events-auto absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4"
      />
      <MusicBufferingOverlay isBusy={isBusy} />
    </>,
    target
  )
}
