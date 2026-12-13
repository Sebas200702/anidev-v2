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
  IconPlaylist,
} from '@tabler/icons-react'
import { TICKET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import type { ReactNode } from 'react'
import { AudioQuietButtons } from './AudioQuietButtons'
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
  /** Button beside the detail (Retry after a failed video switch). */
  onDetailAction?: { label: string; run: () => void }
  queueCount: number
  /** Music tickets (mode, lyrics, version, quality, crossfade, level). */
  tickets?: ReactNode
  isMuted: boolean
  /** Volume, 0-1; with `onVolume` it adds the expanding slider. */
  volume?: number
  onVolume?: (volume: number) => void
  cast?: React.ReactNode
  /** Loop markers drawn over the timeline. */
  timelineOverlay?: ReactNode
  onToggle: () => void
  onSeek: (seconds: number) => void
  onPrevious: () => void
  onNext: () => void
  onToggleMute: () => void
  onQueue: () => void
  /** Shows the fullscreen button (karaoke / video fullscreen). */
  onFullscreen?: () => void
}

const getHeroLabel = (status: PlaybackStatus) => {
  if (status === 'loading') return 'Loading'
  return status === 'playing' ? 'Pause' : 'Play'
}

/** Docked audio-mode control block. */
export function AudioDockBarView(props: Readonly<AudioDockBarViewProps>) {
  const { status } = props
  const isLoading = status === 'loading'
  const meta = props.artist ? `${props.artist} — ${props.title}` : props.title
  return (
    <div className="@container flex flex-col gap-3.5" data-audio-dock-bar>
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
          overlay={props.timelineOverlay}
          onSeek={props.onSeek}
        />
        <span className="font-label min-w-11 text-right text-[13px] text-neutral-300 tabular-nums max-sm:text-xs">
          {props.durationLabel}
        </span>
      </div>
      <p className="font-label flex justify-between gap-4 text-xs tracking-[0.2em] uppercase max-sm:text-[10px] max-sm:tracking-[0.14em]">
        <span className="truncate text-neutral-50">{meta}</span>
        <span className="truncate text-neutral-400" aria-live="polite">
          {isLoading ? 'Loading…' : props.detail}
          {props.onDetailAction && !isLoading ? (
            <button
              type="button"
              onClick={props.onDetailAction.run}
              className="focus-visible:outline-focus ml-3 cursor-pointer text-neutral-50 uppercase underline underline-offset-2 focus-visible:outline-2"
            >
              {props.onDetailAction.label}
            </button>
          ) : null}
        </span>
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        {props.tickets ?? (
          // Without music tickets the queue ticket stands alone; with them it
          // sits between VERSION and CROSSFADE (music.html FIG. 01).
          <button
            type="button"
            aria-label="Queue"
            title="Queue"
            className={TICKET_CLASS}
            onClick={props.onQueue}
          >
            <IconPlaylist
              aria-hidden="true"
              className="size-4 text-neutral-300"
              strokeWidth={1.75}
            />
            <b className="font-bold">{props.queueCount}</b>
          </button>
        )}
        <AudioQuietButtons
          isMuted={props.isMuted}
          volume={props.volume}
          onVolume={props.onVolume}
          onPrevious={props.onPrevious}
          onNext={props.onNext}
          onToggleMute={props.onToggleMute}
          onFullscreen={props.onFullscreen}
          cast={props.cast}
        />
      </div>
    </div>
  )
}
