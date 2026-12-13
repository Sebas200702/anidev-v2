/**
 * TrailerDockBarView — the docked trailer control block, presentational.
 *
 * @module domains/player/components/TrailerDockBar/TrailerDockBarView
 * @remarks
 * Same anatomy as the audio bar (shared-patterns 15.6): hero play, mono
 * times around a smooth timeline (no chapters or thumbnails, T6), a metadata
 * line and tickets. It sits under the video frame, never over it.
 */
import {
  IconArrowsMaximize,
  IconArrowsMinimize,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
  IconPlaylist,
  IconVolume,
  IconVolumeOff,
} from '@tabler/icons-react'
import { Timeline } from '@player/components/Timeline'
import type { PlaybackStatus } from '@player/types'
import { TrailerMoreMenu } from './TrailerMoreMenu'
import { TrailerTickets, type TrailerTicketsProps } from './TrailerTickets'

/** Props of {@link TrailerDockBarView}. */
export interface TrailerDockBarViewProps extends TrailerTicketsProps {
  title: string
  subtitle?: string
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  /** Right side of the metadata line (privacy note, next item, state). */
  detail?: string
  queueCount: number
  isMuted: boolean
  isFullscreen?: boolean
  onToggle: () => void
  onSeek: (seconds: number) => void
  onPrevious: () => void
  onNext: () => void
  onToggleMute: () => void
  onQueue: () => void
  onFullscreen?: () => void
}

const QUIET =
  'focus-visible:outline-focus grid size-9 cursor-pointer place-items-center rounded-editorial text-neutral-300 transition-colors hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2'

const getHeroLabel = (status: PlaybackStatus) => {
  if (status === 'loading') return 'Cargando'
  return status === 'playing' ? 'Pausar' : 'Reproducir'
}

/** Docked trailer control block. */
export function TrailerDockBarView(props: TrailerDockBarViewProps) {
  const { status } = props
  const isLoading = status === 'loading'
  const meta = [props.title, props.subtitle].filter(Boolean).join(' — ')
  return (
    <div className="@container flex flex-col gap-3.5" data-trailer-dock-bar>
      <div className="flex h-14 items-center gap-4 max-sm:h-12 max-sm:gap-3">
        <button
          type="button"
          aria-label={getHeroLabel(status)}
          aria-busy={isLoading}
          onClick={props.onToggle}
          className="focus-visible:outline-focus bg-neutral-50 text-surface shadow-hard grid size-14 shrink-0 cursor-pointer place-items-center rounded-editorial border-2 border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 max-sm:size-12 aria-busy:bg-surface-raised aria-busy:text-neutral-50"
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
          onSeek={props.onSeek}
        />
        <span className="font-label min-w-11 text-right text-[13px] text-neutral-300 tabular-nums max-sm:text-xs">
          {props.durationLabel}
        </span>
      </div>
      <p className="font-label flex justify-between gap-4 text-xs tracking-[0.2em] uppercase max-sm:text-[10px] max-sm:tracking-[0.14em]">
        <span className="truncate text-neutral-50">{meta}</span>
        <span className="truncate text-neutral-400" aria-live="polite">
          {isLoading ? 'Cargando…' : props.detail}
        </span>
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="max-sm:hidden">
          <TrailerTickets {...props} />
        </div>
        <TrailerMoreMenu {...props} />
        <span className="ml-auto flex items-center gap-0.5 max-md:mr-[4.5rem]">
          <button
            type="button"
            aria-label="Anterior"
            className={QUIET}
            onClick={props.onPrevious}
          >
            <IconPlayerSkipBackFilled aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Siguiente"
            className={QUIET}
            onClick={props.onNext}
          >
            <IconPlayerSkipForwardFilled
              aria-hidden="true"
              className="size-5"
            />
          </button>
          <button
            type="button"
            aria-label={props.isMuted ? 'Activar sonido' : 'Silenciar'}
            aria-pressed={props.isMuted}
            className={`${QUIET} aria-pressed:text-editorial-ink`}
            onClick={props.onToggleMute}
          >
            {props.isMuted ? (
              <IconVolumeOff
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.75}
              />
            ) : (
              <IconVolume
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.75}
              />
            )}
          </button>
          <button
            type="button"
            aria-label={`Cola, ${props.queueCount}`}
            className={QUIET}
            onClick={props.onQueue}
          >
            <IconPlaylist
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.75}
            />
          </button>
          {props.onFullscreen ? (
            <button
              type="button"
              aria-label={
                props.isFullscreen
                  ? 'Salir de pantalla completa'
                  : 'Pantalla completa'
              }
              className={QUIET}
              onClick={props.onFullscreen}
            >
              {props.isFullscreen ? (
                <IconArrowsMinimize
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={1.75}
                />
              ) : (
                <IconArrowsMaximize
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={1.75}
                />
              )}
            </button>
          ) : null}
        </span>
      </div>
    </div>
  )
}
