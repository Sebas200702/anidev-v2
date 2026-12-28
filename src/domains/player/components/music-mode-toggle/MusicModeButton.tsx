/**
 * MusicModeButton — audio/video toggle of the music bars, presentational.
 *
 * @module domains/player/components/music-mode-toggle/MusicModeButton
 * @remarks
 * A quiet icon button like Lyrics: pressed while the video is shown. It is
 * disabled, with the reason as its title, when the song has no video, and
 * shows a spinner while a switch loads but stays clickable to switch back.
 */
import { clientText } from '@shared/i18n/translate/client'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { TOUCH_BUTTON } from '@player/components/TouchControls/styles'
import { IconLoader2, IconMovie } from '@tabler/icons-react'

/** Props of {@link MusicModeButton}. */
export interface MusicModeButtonProps {
  isVideo: boolean
  hasVideo: boolean
  isSwitching: boolean
  onToggle: () => void
  /** The pointer or the focus reached the button: a click may follow. */
  onIntent?: () => void
  /**
   * `bar` marks pressed with the colour; `underline` adds the fullscreen bar's
   * rule; `touch` is the 48 px button of the touch fullscreen controls.
   */
  variant?: 'bar' | 'underline' | 'touch'
}

type Variant = NonNullable<MusicModeButtonProps['variant']>

const PRESSED: Record<Variant, string> = {
  bar: 'aria-pressed:text-brand-300',
  touch: `${TOUCH_BUTTON} aria-pressed:text-brand-300`,
  underline:
    'data-[on=true]:border-b-brand-300 data-[on=true]:text-brand-300 border-b-2 border-transparent',
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }
const TOUCH_ICON = { ...ICON, className: 'size-6' }

/** Switches between the audio and the video of the song. */
export function MusicModeButton(props: Readonly<MusicModeButtonProps>) {
  const isDisabled = !props.hasVideo && !props.isVideo
  const variant = props.variant ?? 'bar'
  const icon = variant === 'touch' ? TOUCH_ICON : ICON
  const label = props.isVideo
    ? clientText('Switch to audio')
    : clientText('Switch to video')
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={props.isVideo}
      aria-busy={props.isSwitching || undefined}
      data-on={props.isVideo}
      disabled={isDisabled}
      title={isDisabled ? clientText('No video for this song') : label}
      className={
        variant === 'touch'
          ? PRESSED.touch
          : `${QUIET_CLASS} ${PRESSED[variant]}`
      }
      onClick={props.onToggle}
      onPointerEnter={props.onIntent}
      onFocus={props.onIntent}
    >
      {props.isSwitching ? (
        <IconLoader2
          {...icon}
          className={`${icon.className} animate-spin motion-reduce:animate-none`}
        />
      ) : (
        <IconMovie {...icon} />
      )}
    </button>
  )
}
