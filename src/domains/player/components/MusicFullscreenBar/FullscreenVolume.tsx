/**
 * FullscreenVolume — mute button with an always-visible volume slider.
 *
 * @module domains/player/components/MusicFullscreenBar/FullscreenVolume
 * @remarks
 * The karaoke bar has room for the slider, so it does not wait for hover like
 * the docked {@link VolumeControl}. Mute shares the control's button.
 */
import { clientText } from '@shared/i18n/translate/client'
import { VolumeControl } from '@player/components/VolumeControl'

/** Props of {@link FullscreenVolume}. */
export interface FullscreenVolumeProps {
  isMuted: boolean
  /** Volume, 0-1. */
  volume?: number
  onToggleMute: () => void
  onVolume: (volume: number) => void
}

/** Mute toggle followed by a 96 px volume slider. */
export function FullscreenVolume(props: Readonly<FullscreenVolumeProps>) {
  return (
    <span data-fullscreen-volume className="flex items-center gap-1">
      <VolumeControl
        isMuted={props.isMuted}
        volume={props.volume}
        onToggleMute={props.onToggleMute}
      />
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        aria-label={clientText('Volume')}
        value={props.isMuted ? 0 : (props.volume ?? 1)}
        onChange={(event) => props.onVolume(Number(event.target.value))}
        className="focus-visible:outline-focus accent-brand-300 h-1 w-24 cursor-pointer focus-visible:outline-2 pointer-coarse:hidden"
      />
    </span>
  )
}
