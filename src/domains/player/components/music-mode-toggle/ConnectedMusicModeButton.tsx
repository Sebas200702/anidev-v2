/**
 * ConnectedMusicModeButton — the audio/video toggle wired to the session.
 *
 * @module domains/player/components/music-mode-toggle/ConnectedMusicModeButton
 */
import { MusicModeButton, type MusicModeButtonProps } from './MusicModeButton'
import { useMusicMode } from './use-music-mode'

/** {@link MusicModeButton} reading and driving the music session. */
export function ConnectedMusicModeButton({
  variant,
}: Readonly<Pick<MusicModeButtonProps, 'variant'>>) {
  const mode = useMusicMode()
  return (
    <MusicModeButton
      variant={variant}
      isVideo={mode.isVideo}
      hasVideo={mode.hasVideo}
      isSwitching={mode.isSwitching}
      onToggle={mode.onToggle}
      onIntent={mode.onIntent}
    />
  )
}
