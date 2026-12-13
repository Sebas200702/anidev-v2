/**
 * TrailerFullscreenBarView — compact control row over the fullscreen trailer.
 *
 * @module domains/player/components/TrailerFullscreenBar/TrailerFullscreenBarView
 * @remarks
 * The fullscreen variant of the trailer bar (shared-patterns 15.6): one row
 * over a bottom scrim with play, mute, the time, "Abrir en YouTube" and the
 * way out of fullscreen, above the timeline. Presentational; the connected
 * wrapper hides it three seconds after the last pointer movement while the
 * trailer plays.
 */
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import type { PlaybackStatus } from '@player/types'
import {
  IconArrowsMinimize,
  IconExternalLink,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconVolume,
  IconVolumeOff,
} from '@tabler/icons-react'

/** Props of {@link TrailerFullscreenBarView}. */
export interface TrailerFullscreenBarViewProps {
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  isMuted: boolean
  youtubeUrl: string
  /** Fades the bar out (the viewer is idle). */
  isHidden: boolean
  onToggle: () => void
  onSeek: (seconds: number) => void
  onToggleMute: () => void
  onFullscreen: () => void
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

/** Fullscreen control row. */
export function TrailerFullscreenBarView(props: TrailerFullscreenBarViewProps) {
  const isPlaying = props.status === 'playing'
  return (
    <div
      data-player-region
      data-hidden={props.isHidden}
      className="from-surface/85 pointer-events-auto absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-linear-to-t to-transparent px-4 pt-10 pb-2 transition-opacity duration-150 data-[hidden=true]:pointer-events-none data-[hidden=true]:opacity-0 max-sm:px-3 motion-reduce:transition-none"
    >
      <Timeline
        position={props.position}
        duration={props.duration}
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
        <a
          href={props.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Abrir en YouTube"
          className={`${QUIET_CLASS} ml-auto`}
        >
          <IconExternalLink {...ICON} />
        </a>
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
