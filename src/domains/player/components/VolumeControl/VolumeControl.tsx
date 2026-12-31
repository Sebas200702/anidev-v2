/**
 * VolumeControl — Mute button with a slider that expands beside it.
 *
 * @module domains/player/components/VolumeControl/VolumeControl
 * @remarks
 * Presentational. The slider grows on hover and on keyboard focus within the
 * group and is hidden on touch devices (they keep Mute and the system volume).
 * Without `onVolume` only the Mute button renders.
 */
import { clientText } from '@shared/i18n/translate/client'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { IconVolume, IconVolumeOff } from '@tabler/icons-react'

/** Props of {@link VolumeControl}. */
export interface VolumeControlProps {
  isMuted: boolean
  /** Volume, 0-1. */
  volume?: number
  onToggleMute: () => void
  /** Slider handler; omit to render the Mute button alone. */
  onVolume?: (volume: number) => void
  /** Class of the Mute button; defaults to the quiet 36px button. */
  buttonClassName?: string
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

/** Mute toggle plus expanding volume slider. */
export function VolumeControl({
  isMuted,
  volume = 1,
  onToggleMute,
  onVolume,
  buttonClassName = QUIET_CLASS,
}: Readonly<VolumeControlProps>) {
  return (
    <span data-volume-control className="group/volume flex items-center">
      <button
        type="button"
        aria-label={isMuted ? clientText('Unmute') : clientText('Mute')}
        aria-pressed={isMuted}
        className={buttonClassName}
        onClick={onToggleMute}
      >
        {isMuted ? <IconVolumeOff {...ICON} /> : <IconVolume {...ICON} />}
      </button>
      {onVolume ? (
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          aria-label={clientText('Volume')}
          value={isMuted ? 0 : volume}
          onChange={(event) => onVolume(Number(event.target.value))}
          className="focus-visible:outline-focus accent-brand-300 h-1 w-0 cursor-pointer opacity-0 transition-[width,opacity] duration-150 group-focus-within/volume:ml-1 group-focus-within/volume:w-16 group-focus-within/volume:opacity-100 group-hover/volume:ml-1 group-hover/volume:w-16 group-hover/volume:opacity-100 pointer-coarse:hidden focus-visible:outline-2 motion-reduce:transition-none"
        />
      ) : null}
    </span>
  )
}
