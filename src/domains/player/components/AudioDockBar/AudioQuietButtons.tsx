/**
 * AudioQuietButtons — the quiet icon group at the end of the audio bar.
 *
 * @module domains/player/components/AudioDockBar/AudioQuietButtons
 */
import {
  IconMaximize,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
  IconVolume,
  IconVolumeOff,
} from '@tabler/icons-react'
import { PrefsButton } from '@player/components/PrefsPanel/PrefsButton'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import type { ReactNode } from 'react'

/** Props of {@link AudioQuietButtons}. */
export interface AudioQuietButtonsProps {
  isMuted: boolean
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
export function AudioQuietButtons(props: AudioQuietButtonsProps) {
  return (
    <span className="ml-auto flex items-center gap-0.5 max-md:mr-[4.5rem]">
      <button
        type="button"
        aria-label="Anterior"
        className={QUIET_CLASS}
        onClick={props.onPrevious}
      >
        <IconPlayerSkipBackFilled aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        aria-label="Siguiente"
        className={QUIET_CLASS}
        onClick={props.onNext}
      >
        <IconPlayerSkipForwardFilled aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        aria-label={props.isMuted ? 'Activar sonido' : 'Silenciar'}
        aria-pressed={props.isMuted}
        className={QUIET_CLASS}
        onClick={props.onToggleMute}
      >
        {props.isMuted ? <IconVolumeOff {...ICON} /> : <IconVolume {...ICON} />}
      </button>
      {props.onFullscreen ? (
        <button
          type="button"
          aria-label="Pantalla completa"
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
