/**
 * MusicModeButton — audio/video toggle of the music bars, presentational.
 *
 * @module domains/player/components/music-mode-toggle/MusicModeButton
 * @remarks
 * A quiet icon button like Lyrics: pressed while the video is shown. It is
 * disabled, with the reason as its title, when the song has no video, and
 * shows a spinner while a switch loads but stays clickable to switch back.
 */
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { IconLoader2, IconMovie } from '@tabler/icons-react'

/** Props of {@link MusicModeButton}. */
export interface MusicModeButtonProps {
  isVideo: boolean
  hasVideo: boolean
  isSwitching: boolean
  onToggle: () => void
  /** `bar` marks pressed with the colour; `underline` adds the fullscreen bar's rule. */
  variant?: 'bar' | 'underline'
}

const PRESSED: Record<'bar' | 'underline', string> = {
  bar: 'aria-pressed:text-brand-300',
  underline:
    'data-[on=true]:border-b-brand-300 data-[on=true]:text-brand-300 border-b-2 border-transparent',
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

/** Switches between the audio and the video of the song. */
export function MusicModeButton(props: Readonly<MusicModeButtonProps>) {
  const isDisabled = !props.hasVideo && !props.isVideo
  const label = props.isVideo ? 'Switch to audio' : 'Switch to video'
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={props.isVideo}
      aria-busy={props.isSwitching || undefined}
      data-on={props.isVideo}
      disabled={isDisabled}
      title={isDisabled ? 'No video for this song' : label}
      className={`${QUIET_CLASS} ${PRESSED[props.variant ?? 'bar']}`}
      onClick={props.onToggle}
    >
      {props.isSwitching ? (
        <IconLoader2
          {...ICON}
          className="size-5 animate-spin motion-reduce:animate-none"
        />
      ) : (
        <IconMovie {...ICON} />
      )}
    </button>
  )
}
