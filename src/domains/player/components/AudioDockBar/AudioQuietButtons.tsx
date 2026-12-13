/**
 * AudioQuietButtons — the quiet icon group at the end of the audio bar.
 *
 * @module domains/player/components/AudioDockBar/AudioQuietButtons
 */
import {
  IconMaximize,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
} from '@tabler/icons-react'
import { VolumeControl } from '@player/components/VolumeControl'
import { PrefsButton } from '@player/components/PrefsPanel/PrefsButton'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import type { ReactNode } from 'react'

/** Props of {@link AudioQuietButtons}. */
export interface AudioQuietButtonsProps {
  isMuted: boolean
  /** Volume, 0-1; with `onVolume` it adds the expanding slider. */
  volume?: number
  onVolume?: (volume: number) => void
  onPrevious: () => void
  onNext: () => void
  onToggleMute: () => void
  /** Shows the fullscreen button (karaoke / video fullscreen). */
  onFullscreen?: () => void
  /** Cast button, shown in video mode. */
  cast?: ReactNode
}

const ICON = { 'aria-hidden': true, className: 'size-5', strokeWidth: 1.75 }

/** Previous, next, mute and fullscreen. */
export function AudioQuietButtons(props: Readonly<AudioQuietButtonsProps>) {
  return (
    <span className="ml-auto flex items-center gap-0.5 max-md:mr-[4.5rem]">
      <button
        type="button"
        aria-label="Previous"
        className={QUIET_CLASS}
        onClick={props.onPrevious}
      >
        <IconPlayerSkipBackFilled aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        aria-label="Next"
        className={QUIET_CLASS}
        onClick={props.onNext}
      >
        <IconPlayerSkipForwardFilled aria-hidden="true" className="size-5" />
      </button>
      <VolumeControl
        isMuted={props.isMuted}
        volume={props.volume}
        onToggleMute={props.onToggleMute}
        onVolume={props.onVolume}
      />
      {props.onFullscreen ? (
        <button
          type="button"
          aria-label="Fullscreen"
          className={QUIET_CLASS}
          onClick={props.onFullscreen}
        >
          <IconMaximize {...ICON} />
        </button>
      ) : null}
      {props.cast}
      <PrefsButton />
    </span>
  )
}
