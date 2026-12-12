/**
 * MiniTransport — transport row of the mini-player card, presentational.
 *
 * @module domains/player/components/MiniPlayer/MiniTransport
 */
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
  IconPlaylist,
} from '@tabler/icons-react'
import type { PlaybackStatus } from '@player/types'

/** Classes of the 36px icon buttons of the card. */
export const MINI_BUTTON =
  'focus-visible:outline-focus grid size-9 shrink-0 cursor-pointer place-items-center rounded-editorial text-neutral-200 transition-colors hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2'

/** Props of {@link MiniTransport}. */
export interface MiniTransportProps {
  status: PlaybackStatus
  positionLabel: string
  durationLabel: string
  onToggle: () => void
  onPrevious: () => void
  onNext: () => void
  onQueue?: () => void
}

/** Previous, play/pause, next, time and the optional queue button. */
export function MiniTransport(props: MiniTransportProps) {
  const BUTTON = MINI_BUTTON
  const isPlaying = props.status === 'playing'
  return (
    <div className="flex items-center gap-0.5 px-1 pb-1">
      <button
        type="button"
        aria-label="Anterior"
        className={BUTTON}
        onClick={props.onPrevious}
      >
        <IconPlayerSkipBackFilled aria-hidden="true" className="size-5" />
      </button>
      <button
        type="button"
        aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
        className={BUTTON}
        onClick={props.onToggle}
      >
        {isPlaying ? (
          <IconPlayerPauseFilled aria-hidden="true" className="size-5" />
        ) : (
          <IconPlayerPlayFilled aria-hidden="true" className="size-5" />
        )}
      </button>
      <button
        type="button"
        aria-label="Siguiente"
        className={BUTTON}
        onClick={props.onNext}
      >
        <IconPlayerSkipForwardFilled aria-hidden="true" className="size-5" />
      </button>
      <span className="font-label ml-2 text-xs text-neutral-200 tabular-nums">
        {props.positionLabel}
        <span className="text-neutral-400"> / {props.durationLabel}</span>
      </span>
      <span className="flex-1" />
      {props.onQueue ? (
        <button
          type="button"
          aria-label="Ver la cola"
          className={BUTTON}
          onClick={props.onQueue}
        >
          <IconPlaylist aria-hidden="true" className="size-5" strokeWidth={2} />
        </button>
      ) : null}
    </div>
  )
}
