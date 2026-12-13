/**
 * AudioDockBarView — the docked music bar (audio mode), presentational.
 *
 * @module domains/player/components/AudioDockBar/AudioDockBarView
 * @remarks
 * Editorial block following shared-patterns 15.6 (v11): one hero play
 * button, mono times around a sectioned timeline, a metadata line and text
 * tickets with icons. It has no panel fill; it sits on the page surface under
 * the artwork, in the player column.
 */
import {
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

/** Props of {@link AudioDockBarView}. */
export interface AudioDockBarViewProps {
  title: string
  artist?: string
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  /** Right side of the metadata line (next track, or the state). */
  detail?: string
  queueCount: number
  isMuted: boolean
  cast?: React.ReactNode
  onToggle: () => void
  onSeek: (seconds: number) => void
  onPrevious: () => void
  onNext: () => void
  onToggleMute: () => void
  onQueue: () => void
}

const TICKET =
  'font-label focus-visible:outline-focus inline-flex h-9 cursor-pointer items-center gap-2 rounded-editorial border-2 border-neutral-500 px-3 text-[11px] tracking-[0.16em] text-neutral-50 uppercase transition-colors hover:border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2'
const QUIET =
  'focus-visible:outline-focus grid size-9 cursor-pointer place-items-center rounded-editorial text-neutral-300 transition-colors hover:bg-white/10 hover:text-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2'

const getHeroLabel = (status: PlaybackStatus) => {
  if (status === 'loading') return 'Cargando'
  return status === 'playing' ? 'Pausar' : 'Reproducir'
}

/** Docked audio-mode control block. */
export function AudioDockBarView(props: AudioDockBarViewProps) {
  const { status } = props
  const isLoading = status === 'loading'
  const meta = props.artist ? `${props.artist} — ${props.title}` : props.title
  return (
    <div className="flex flex-col gap-3.5" data-audio-dock-bar>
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
      <div className="flex items-center gap-2.5">
        <button type="button" className={TICKET} onClick={props.onQueue}>
          <IconPlaylist
            aria-hidden="true"
            className="size-4 text-neutral-300"
            strokeWidth={1.75}
          />
          <span className="text-neutral-400">Cola</span>
          <span>{props.queueCount}</span>
        </button>
        <span className="ml-auto flex items-center gap-0.5">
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
          {props.cast}
        </span>
      </div>
    </div>
  )
}
