/**
 * EpisodeDockBarView — the docked episode bar, presentational.
 *
 * @module domains/player/components/EpisodeDockBar/EpisodeDockBarView
 * @remarks
 * Shared-patterns 15.6 (v11): hero play, mono times around the sectioned
 * timeline, a metadata line, the ticket row and a quiet icon group. No panel
 * fill: it sits on the page surface under the video, in the player column.
 */
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import type { PlaybackStatus } from '@player/types'
import {
  IconArrowsMaximize,
  IconPictureInPicture,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
  IconVolume,
  IconVolumeOff,
} from '@tabler/icons-react'
import { EpisodeTickets, type EpisodeTicketsProps } from './EpisodeTickets'

/** Props of {@link EpisodeDockBarView}. */
export interface EpisodeDockBarViewProps {
  headline: string
  /** Right side of the metadata line: state, segment jump or next episode. */
  detail?: string
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  sections: readonly number[]
  skippable: readonly number[]
  activeSection?: number
  tickets: EpisodeTicketsProps
  isMuted: boolean
  canPrevious: boolean
  canNext: boolean
  canPip: boolean
  onToggle: () => void
  onSeek: (seconds: number) => void
  onPrevious: () => void
  onNext: () => void
  onToggleMute: () => void
  onPip: () => void
  onFullscreen: () => void
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

const heroLabel = (status: PlaybackStatus) => {
  if (status === 'loading') return 'Cargando'
  return status === 'playing' ? 'Pausar' : 'Reproducir'
}

/** Docked control block of the current episode. */
export function EpisodeDockBarView(props: EpisodeDockBarViewProps) {
  const { status } = props
  const isBusy = status === 'loading'
  return (
    <div className="flex flex-col gap-3.5" data-episode-dock-bar>
      <div className="flex h-14 items-center gap-4 max-sm:h-12 max-sm:gap-3">
        <button
          type="button"
          aria-label={heroLabel(status)}
          aria-busy={isBusy}
          onClick={props.onToggle}
          className="focus-visible:outline-focus bg-neutral-50 text-surface shadow-hard aria-busy:bg-surface-raised grid size-14 shrink-0 cursor-pointer place-items-center rounded-editorial border-2 border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 max-sm:size-12 aria-busy:text-neutral-50"
        >
          {status === 'playing' ? (
            <IconPlayerPauseFilled aria-hidden="true" className="size-6" />
          ) : (
            <IconPlayerPlayFilled aria-hidden="true" className="size-6" />
          )}
        </button>
        <span className="font-label min-w-11 text-[13px] text-neutral-200 tabular-nums max-sm:text-xs">
          {props.positionLabel}
        </span>
        <Timeline
          position={props.position}
          duration={props.duration}
          sections={props.sections}
          skippable={props.skippable}
          activeSection={props.activeSection}
          onSeek={props.onSeek}
        />
        <span className="font-label min-w-11 text-right text-[13px] text-neutral-300 tabular-nums max-sm:text-xs">
          {props.durationLabel}
        </span>
      </div>
      <p className="font-label flex justify-between gap-4 text-xs tracking-[0.2em] uppercase max-sm:text-[10px] max-sm:tracking-[0.14em]">
        <span className="truncate text-neutral-50">{props.headline}</span>
        <span
          className="text-editorial-ink truncate"
          aria-live="polite"
          data-detail
        >
          {props.detail}
        </span>
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        <EpisodeTickets {...props.tickets} />
        <span className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            aria-label="Anterior"
            disabled={!props.canPrevious}
            className={QUIET_CLASS}
            onClick={props.onPrevious}
          >
            <IconPlayerSkipBackFilled {...ICON} />
          </button>
          <button
            type="button"
            aria-label="Siguiente"
            disabled={!props.canNext}
            className={QUIET_CLASS}
            onClick={props.onNext}
          >
            <IconPlayerSkipForwardFilled {...ICON} />
          </button>
          <button
            type="button"
            aria-label={props.isMuted ? 'Activar sonido' : 'Silenciar'}
            aria-pressed={props.isMuted}
            className={QUIET_CLASS}
            onClick={props.onToggleMute}
          >
            {props.isMuted ? (
              <IconVolumeOff {...ICON} />
            ) : (
              <IconVolume {...ICON} />
            )}
          </button>
          <button
            type="button"
            aria-label="Imagen en imagen"
            disabled={!props.canPip}
            className={QUIET_CLASS}
            onClick={props.onPip}
          >
            <IconPictureInPicture {...ICON} />
          </button>
          <button
            type="button"
            aria-label="Pantalla completa"
            className={QUIET_CLASS}
            onClick={props.onFullscreen}
          >
            <IconArrowsMaximize {...ICON} />
          </button>
        </span>
      </div>
    </div>
  )
}
