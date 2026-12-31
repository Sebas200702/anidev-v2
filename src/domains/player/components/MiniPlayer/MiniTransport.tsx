/**
 * MiniTransport — transport row of the mini-player card, presentational.
 *
 * @module domains/player/components/MiniPlayer/MiniTransport
 */
import { clientText } from '@shared/i18n/translate/client'
import { PlayPauseGlyph } from '@player/components/music-mode-toggle/PlayPauseGlyph'
import { LOCKED_CLASS, lockedLabel } from '@player/components/ControlBar'
import type { RoomAction } from '@player/services/room-session'
import {
  IconList,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
} from '@tabler/icons-react'
import type { PlaybackStatus } from '@player/types'
import type { ReactNode } from 'react'

/** Classes of the 36px icon buttons of the card. */
export const MINI_BUTTON =
  'focus-visible:outline-focus grid size-9 shrink-0 cursor-pointer place-items-center rounded-editorial text-neutral-50 transition-colors hover:bg-veil/10 focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent'

/** Tooltip of the expand button of an item that has no page of its own. */
export const NO_PAGE_HINT = 'This item has no page to expand to yet'

/** Props of {@link MiniTransport}. */
export interface MiniTransportProps {
  status: PlaybackStatus
  /** Music buffers or switches: play/pause shows a ring. */
  isBusy?: boolean
  /** Extra button before the queue (the music audio/video toggle). */
  modeToggle?: ReactNode
  positionLabel: string
  durationLabel: string
  onToggle: () => void
  onPrevious: () => void
  onNext: () => void
  /** Something follows the current item (default `true`). */
  canNext?: boolean
  /** In a room: shared actions this person may not do. */
  locked?: readonly RoomAction[]
  onQueue: () => void
}

/** Previous, play/pause, next, time and the optional queue button. */
export function MiniTransport(props: Readonly<MiniTransportProps>) {
  const BUTTON = MINI_BUTTON
  const isPlaying = props.status === 'playing'
  const isSkipLocked = props.locked?.includes('skip')
  const isPlayLocked = props.locked?.includes('play')
  const look = (isLocked?: boolean) =>
    isLocked ? `${BUTTON} ${LOCKED_CLASS}` : BUTTON
  return (
    <div className="flex items-center gap-0.5 pr-[18px] pb-1 pl-1">
      <button
        type="button"
        aria-label={lockedLabel(clientText('Previous'), isSkipLocked)}
        className={look(isSkipLocked)}
        onClick={props.onPrevious}
      >
        <IconPlayerSkipBack
          aria-hidden="true"
          className="size-5"
          strokeWidth={2}
        />
      </button>
      <button
        type="button"
        aria-label={lockedLabel(
          isPlaying ? clientText('Pause') : clientText('Play'),
          isPlayLocked
        )}
        aria-busy={props.isBusy || undefined}
        className={look(isPlayLocked)}
        onClick={props.onToggle}
      >
        <PlayPauseGlyph
          isPlaying={isPlaying}
          isBusy={props.isBusy}
          className="size-5"
        />
      </button>
      <button
        type="button"
        aria-label={lockedLabel(clientText('Next'), isSkipLocked)}
        disabled={props.canNext === false && !isSkipLocked}
        className={look(isSkipLocked)}
        onClick={props.onNext}
      >
        <IconPlayerSkipForward
          aria-hidden="true"
          className="size-5"
          strokeWidth={2}
        />
      </button>
      <span className="font-label text-11 ml-2 min-w-0 truncate text-neutral-300 tabular-nums">
        {props.positionLabel} / {props.durationLabel}
      </span>
      <span className="flex-1" />
      {props.modeToggle}
      <button
        type="button"
        aria-label={clientText('View queue')}
        className={BUTTON}
        onClick={props.onQueue}
      >
        <IconList aria-hidden="true" className="size-5" strokeWidth={2} />
      </button>
    </div>
  )
}
