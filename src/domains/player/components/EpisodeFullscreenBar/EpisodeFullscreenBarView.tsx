/**
 * EpisodeFullscreenBarView — compact icon row over the picture, fullscreen.
 *
 * @module domains/player/components/EpisodeFullscreenBar/EpisodeFullscreenBarView
 * @remarks
 * The fullscreen variant of the docked bar (shared-patterns 15.6): the same
 * controls in one row over a bottom scrim, menus opening upward, hidden three
 * seconds after the last pointer movement while playing.
 */
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import {
  EpisodeTickets,
  type EpisodeTicketsProps,
} from '@player/components/EpisodeDockBar/EpisodeTickets'
import type { EpisodeDockBarViewProps } from '@player/components/EpisodeDockBar'
import {
  IconArrowsMinimize,
  IconPictureInPicture,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
  IconVolume,
  IconVolumeOff,
} from '@tabler/icons-react'

/** Props of {@link EpisodeFullscreenBarView}. */
export interface EpisodeFullscreenBarViewProps
  extends Omit<EpisodeDockBarViewProps, 'tickets'> {
  tickets: EpisodeTicketsProps
  /** Fades the bar out (the viewer is idle). */
  isHidden: boolean
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

/** Fullscreen control row. */
export function EpisodeFullscreenBarView(props: EpisodeFullscreenBarViewProps) {
  const isPlaying = props.status === 'playing'
  return (
    <div
      data-player-region
      data-hidden={props.isHidden}
      className="from-surface/85 pointer-events-auto absolute inset-x-0 bottom-0 z-30 flex flex-col gap-1 bg-linear-to-t to-transparent px-4 pt-10 pb-2 transition-opacity duration-150 data-[hidden=true]:pointer-events-none data-[hidden=true]:opacity-0 max-sm:px-3 motion-reduce:transition-none"
    >
      <Timeline
        position={props.position}
        duration={props.duration}
        sections={props.sections}
        skippable={props.skippable}
        activeSection={props.activeSection}
        renderPreview={props.renderPreview}
        onSeek={props.onSeek}
      />
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
          className={QUIET_CLASS}
          onClick={props.onToggle}
        >
          {isPlaying ? (
            <IconPlayerPauseFilled {...ICON} />
          ) : (
            <IconPlayerPlayFilled {...ICON} />
          )}
        </button>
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
        <span className="font-label mx-2 truncate text-xs text-neutral-200 tabular-nums">
          {props.positionLabel}{' '}
          <span className="text-neutral-400">/ {props.durationLabel}</span>
        </span>
        <span className="ml-auto flex items-center gap-2 max-sm:hidden">
          <EpisodeTickets {...props.tickets} placement="top" />
        </span>
        {props.cast}
        <button
          type="button"
          aria-label="Imagen en imagen"
          disabled={!props.canPip}
          className={`${QUIET_CLASS} max-sm:ml-auto`}
          onClick={props.onPip}
        >
          <IconPictureInPicture {...ICON} />
        </button>
        <button
          type="button"
          aria-label="Salir de pantalla completa"
          className={QUIET_CLASS}
          onClick={props.onFullscreen}
        >
          <IconArrowsMinimize {...ICON} />
        </button>
      </div>
    </div>
  )
}
