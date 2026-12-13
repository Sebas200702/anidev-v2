/**
 * MusicFullscreenBarView — compact control row over the music picture.
 *
 * @module domains/player/components/MusicFullscreenBar/MusicFullscreenBarView
 * @remarks
 * The fullscreen variant of the docked music bar (same overlay pattern as the
 * episode bar, music.html FIG. 03 and 05): timeline over a bottom scrim, then
 * play, previous, next, mute, volume, the time, the lyrics toggle, the AUDIO | VIDEO segment, cast and
 * the exit button. Hidden by the container after 3 s without movement.
 */
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { ModeSegment } from '@player/components/MusicTickets/ModeSegment'
import { Timeline } from '@player/components/Timeline'
import {
  IconArrowsMinimize,
  IconMicrophone2,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
} from '@tabler/icons-react'
import { FullscreenQueueTicket } from './FullscreenQueueTicket'
import { FullscreenVolume } from './FullscreenVolume'
import type { PlaybackStatus } from '@player/types'
import type { ReactNode } from 'react'

/** Props of {@link MusicFullscreenBarView}. */
export interface MusicFullscreenBarViewProps {
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  mode: 'audio' | 'video'
  hasVideo: boolean
  isSwitching: boolean
  /** Mode being loaded, shown as picked while it loads. */
  pendingMode?: 'audio' | 'video'
  isMuted: boolean
  /** Volume, 0-1. */
  volume?: number
  /** The lyrics layer is on. */
  isLyricsVisible?: boolean
  /** Fades the bar out (the viewer is idle). */
  isHidden: boolean
  /** Loop markers over the timeline. */
  timelineOverlay?: ReactNode
  cast?: ReactNode
  /** Tracks in the queue; shows the queue ticket with `onQueue`. */
  queueCount?: number
  isQueueOpen?: boolean
  queuePanel?: ReactNode
  onQueue?: () => void
  onToggle: () => void
  onSeek: (seconds: number) => void
  onPrevious: () => void
  onNext: () => void
  onToggleMute: () => void
  onVolume: (volume: number) => void
  onToggleLyrics: () => void
  onMode: (mode: 'audio' | 'video') => void
  onExit: () => void
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

/** Fullscreen control row. */
export function MusicFullscreenBarView(
  props: Readonly<MusicFullscreenBarViewProps>
) {
  const isPlaying = props.status === 'playing'
  return (
    <div
      data-player-region
      data-music-fullscreen-bar
      data-hidden={props.isHidden}
      className="from-black/85 pointer-events-auto absolute inset-x-0 bottom-0 z-10 flex flex-col gap-1 bg-linear-to-t to-transparent px-4 pt-10 pb-2 transition-opacity duration-150 data-[hidden=true]:pointer-events-none data-[hidden=true]:opacity-0 max-sm:px-3 motion-reduce:transition-none"
    >
      <Timeline
        position={props.position}
        duration={props.duration}
        overlay={props.timelineOverlay}
        onSeek={props.onSeek}
      />
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label={isPlaying ? 'Pause' : 'Play'}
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
          aria-label="Previous"
          className={QUIET_CLASS}
          onClick={props.onPrevious}
        >
          <IconPlayerSkipBackFilled {...ICON} />
        </button>
        <button
          type="button"
          aria-label="Next"
          className={QUIET_CLASS}
          onClick={props.onNext}
        >
          <IconPlayerSkipForwardFilled {...ICON} />
        </button>
        <FullscreenVolume
          isMuted={props.isMuted}
          volume={props.volume}
          onToggleMute={props.onToggleMute}
          onVolume={props.onVolume}
        />
        <span className="font-label mx-2 truncate text-xs text-neutral-200 tabular-nums">
          {props.positionLabel}{' '}
          <span className="text-neutral-400">/ {props.durationLabel}</span>
        </span>
        <span className="ml-auto flex items-center gap-2">
          <button
            type="button"
            aria-label="Lyrics"
            aria-pressed={props.isLyricsVisible === true}
            data-on={props.isLyricsVisible === true}
            className={`${QUIET_CLASS} data-[on=true]:border-b-brand-300 data-[on=true]:text-brand-300 border-b-2 border-transparent`}
            onClick={props.onToggleLyrics}
          >
            <IconMicrophone2 {...ICON} />
          </button>
          <ModeSegment
            mode={props.mode}
            pendingMode={props.pendingMode}
            hasVideo={props.hasVideo}
            isDisabled={false}
            onMode={props.onMode}
            variant="media"
          />
        </span>
        {props.cast}
        {props.onQueue ? (
          <FullscreenQueueTicket
            count={props.queueCount ?? 0}
            isOpen={props.isQueueOpen === true}
            onClick={props.onQueue}
          />
        ) : null}
        <button
          type="button"
          aria-label="Exit fullscreen"
          className={QUIET_CLASS}
          onClick={props.onExit}
        >
          <IconArrowsMinimize {...ICON} />
        </button>
      </div>
      {props.queuePanel}
    </div>
  )
}
