/**
 * TouchMusicActions — top-bar actions of the touch fullscreen music controls.
 *
 * @module domains/player/components/MusicFullscreenBar/TouchMusicActions
 * @remarks
 * The audio/video toggle sits next to cast, before the queue and the gear, so
 * a phone in fullscreen can leave the video without opening the settings.
 */
import { CastButton } from '@player/components/CastButton'
import { ConnectedMusicModeButton } from '@player/components/music-mode-toggle'

/** Audio/video toggle plus cast, at the 48 px touch size. */
export function TouchMusicActions() {
  return (
    <>
      <ConnectedMusicModeButton variant="touch" />
      <CastButton />
    </>
  )
}
