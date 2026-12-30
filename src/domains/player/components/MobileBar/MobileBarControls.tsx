/**
 * MobileBarControls — the button row of the mobile bar, presentational.
 *
 * @module domains/player/components/MobileBar/MobileBarControls
 * @remarks
 * Media items get play/pause, next and queue; a manga chapter is read, so it
 * gets previous and next page and no playback or queue buttons (FIG. 29).
 */
import { clientText } from '@shared/i18n/translate/client'
import { PlayPauseGlyph } from '@player/components/music-mode-toggle/PlayPauseGlyph'
import {
  IconList,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
  IconX,
} from '@tabler/icons-react'
import type { MobileBarViewProps } from './MobileBarView'

/** Classes of the 44 px icon buttons of the bar. */
const BUTTON =
  'focus-visible:outline-focus grid size-11 shrink-0 cursor-pointer place-items-center rounded-editorial text-neutral-50 hover:bg-veil/10 focus-visible:outline-2 focus-visible:-outline-offset-2'

type Props = Pick<
  MobileBarViewProps,
  | 'variant'
  | 'status'
  | 'isBusy'
  | 'onToggle'
  | 'onPrevious'
  | 'onNext'
  | 'onQueue'
  | 'onClose'
  | 'closeLabel'
>

/** Buttons of the bar for the item's variant. */
export function MobileBarControls(props: Readonly<Props>) {
  const isPlaying = props.status === 'playing'
  const isReader = props.variant === 'reader'
  return (
    <>
      {isReader ? (
        <button
          type="button"
          aria-label={clientText('Previous page')}
          className={BUTTON}
          onClick={props.onPrevious}
        >
          <IconPlayerSkipBack
            aria-hidden="true"
            className="size-5"
            strokeWidth={2}
          />
        </button>
      ) : (
        <button
          type="button"
          aria-label={isPlaying ? clientText('Pause') : clientText('Play')}
          aria-busy={props.isBusy || undefined}
          className={BUTTON}
          onClick={props.onToggle}
        >
          <PlayPauseGlyph
            isPlaying={isPlaying}
            isBusy={props.isBusy}
            className="size-6"
          />
        </button>
      )}
      <button
        type="button"
        aria-label={isReader ? clientText('Next page') : clientText('Next')}
        className={BUTTON}
        onClick={props.onNext}
      >
        <IconPlayerSkipForward
          aria-hidden="true"
          className="size-5"
          strokeWidth={2}
        />
      </button>
      {isReader ? null : (
        <button
          type="button"
          aria-label={clientText('View queue')}
          className={BUTTON}
          onClick={props.onQueue}
        >
          <IconList aria-hidden="true" className="size-5" strokeWidth={2} />
        </button>
      )}
      {props.onClose ? (
        <button
          type="button"
          aria-label={props.closeLabel ?? clientText('Close player')}
          className={BUTTON}
          onClick={(event) => props.onClose?.(event.currentTarget)}
        >
          <IconX aria-hidden="true" className="size-5" strokeWidth={2} />
        </button>
      ) : null}
    </>
  )
}
