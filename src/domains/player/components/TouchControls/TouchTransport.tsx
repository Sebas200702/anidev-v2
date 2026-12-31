/**
 * TouchTransport — the big playback buttons at the center of the picture.
 *
 * @module domains/player/components/TouchControls/TouchTransport
 * @remarks
 * Play is the primary button of the frame (as the docked center play), at
 * 72px; ±10 s sit next to it and previous / next on the outside.
 */
import { clientText } from '@shared/i18n/translate/client'
import { BusyGlyph } from '@player/components/music-mode-toggle/BusyGlyph'
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
  IconRewindBackward10,
  IconRewindForward10,
} from '@tabler/icons-react'
import { TOUCH_BUTTON } from './styles'
import type { TouchControlsProps } from './types'
import { SEEK_STEP_SECONDS } from './use-tap-gesture'

const SEEK_ICON = {
  className: 'size-8',
  strokeWidth: 1.75,
  'aria-hidden': true,
} as const
const SKIP_ICON = { className: 'size-6', 'aria-hidden': true } as const

type Props = Pick<
  TouchControlsProps,
  | 'status'
  | 'isBusy'
  | 'canPrevious'
  | 'canNext'
  | 'onPrevious'
  | 'onNext'
  | 'onToggle'
> & { onSeekBy: (seconds: number) => void }

export function TouchTransport(props: Readonly<Props>) {
  const isPlaying = props.status === 'playing'
  const Glyph = isPlaying ? IconPlayerPauseFilled : IconPlayerPlayFilled
  return (
    <>
      {props.onPrevious ? (
        <button
          type="button"
          aria-label={clientText('Previous')}
          disabled={props.canPrevious === false}
          className={TOUCH_BUTTON}
          onClick={props.onPrevious}
        >
          <IconPlayerSkipBackFilled {...SKIP_ICON} />
        </button>
      ) : null}
      <button
        type="button"
        aria-label={clientText('Back {seconds} seconds', {
          seconds: SEEK_STEP_SECONDS,
        })}
        className={`${TOUCH_BUTTON} size-14!`}
        onClick={() => props.onSeekBy(-SEEK_STEP_SECONDS)}
      >
        <IconRewindBackward10 {...SEEK_ICON} />
      </button>
      <button
        type="button"
        aria-label={isPlaying ? clientText('Pause') : clientText('Play')}
        aria-busy={props.isBusy || undefined}
        className="button-primary size-18 shrink-0 touch-manipulation p-0! active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        onClick={props.onToggle}
      >
        {props.isBusy ? (
          <BusyGlyph className="size-9" />
        ) : (
          <Glyph aria-hidden="true" className="size-9" />
        )}
      </button>
      <button
        type="button"
        aria-label={clientText('Forward {seconds} seconds', {
          seconds: SEEK_STEP_SECONDS,
        })}
        className={`${TOUCH_BUTTON} size-14!`}
        onClick={() => props.onSeekBy(SEEK_STEP_SECONDS)}
      >
        <IconRewindForward10 {...SEEK_ICON} />
      </button>
      {props.onNext ? (
        <button
          type="button"
          aria-label={clientText('Next')}
          disabled={props.canNext === false}
          className={TOUCH_BUTTON}
          onClick={props.onNext}
        >
          <IconPlayerSkipForwardFilled {...SKIP_ICON} />
        </button>
      ) : null}
    </>
  )
}
