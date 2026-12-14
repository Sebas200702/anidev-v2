/**
 * AudioDockBarView — the docked music bar, presentational.
 *
 * @module domains/player/components/AudioDockBar/AudioDockBarView
 * @remarks
 * The shared `ControlBar`: hero play, mono times around the timeline (with
 * the loop markers); the meta line (`Artist — Title`, then the settings
 * summary or a passing notice); the song's own icons — previous, next,
 * volume, lyrics, queue — before the gear and fullscreen. View as, version,
 * quality, sound, sleep timer and loop live in the settings aside.
 */
import { ControlBar, HeroButton } from '@player/components/ControlBar'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import { VolumeControl } from '@player/components/VolumeControl'
import { toggleSettings } from '@player/services/settings-aside'
import type { PlaybackStatus } from '@player/types'
import {
  IconMicrophone2,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
  IconPlaylist,
} from '@tabler/icons-react'
import type { ReactNode } from 'react'

export interface AudioDockBarViewProps {
  title: string
  artist?: string
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  /** Passing notice of the meta line (next track, the state, a failure). */
  detail?: string
  /** What the settings aside has chosen (`Video / 720p / v2`). */
  summary?: string
  /** Button beside the notice (Retry after a failed video switch). */
  onDetailAction?: { label: string; run: () => void }
  queueCount: number
  /** Lyrics toggle; omitted in video mode. */
  isLyricsVisible?: boolean
  onToggleLyrics?: () => void
  /** Running extras (sleep countdown, loop) on the left of the icon row. */
  extra?: ReactNode
  isMuted: boolean
  /** Volume, 0-1; with `onVolume` it adds the expanding slider. */
  volume?: number
  onVolume?: (volume: number) => void
  cast?: ReactNode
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
  onSettings?: () => void
  isSettingsOpen?: boolean
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }
const TIME = 'font-label min-w-11 text-[13px] tabular-nums max-sm:text-xs'

function RetryButton({
  action,
}: Readonly<{ action: { label: string; run: () => void } }>) {
  return (
    <button
      type="button"
      onClick={action.run}
      className="focus-visible:outline-focus font-label cursor-pointer text-xs tracking-[0.14em] text-neutral-50 uppercase underline underline-offset-2 focus-visible:outline-2"
    >
      {action.label}
    </button>
  )
}

export function AudioDockBarView(props: Readonly<AudioDockBarViewProps>) {
  const isLoading = props.status === 'loading'
  const item = props.artist ? `${props.artist} — ${props.title}` : props.title
  const action = isLoading ? undefined : props.onDetailAction
  return (
    <ControlBar
      dataName="audio-dock-bar"
      hero={
        <div className="flex h-14 items-center gap-4 max-sm:h-12 max-sm:gap-3">
          <HeroButton status={props.status} onToggle={props.onToggle} />
          <span className={`${TIME} text-neutral-200`}>
            {props.positionLabel}
          </span>
          <Timeline
            position={props.position}
            duration={props.duration}
            overlay={props.timelineOverlay}
            onSeek={props.onSeek}
          />
          <span className={`${TIME} text-right text-neutral-300`}>
            {props.durationLabel}
          </span>
        </div>
      }
      meta={{
        item,
        summary: props.summary,
        notice: isLoading ? 'Loading…' : props.detail,
      }}
      extra={
        action || props.extra ? (
          <>
            {action ? <RetryButton action={action} /> : null}
            {props.extra}
          </>
        ) : undefined
      }
      own={
        <>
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
          <VolumeControl
            isMuted={props.isMuted}
            volume={props.volume}
            onToggleMute={props.onToggleMute}
            onVolume={props.onVolume}
          />
          {props.onToggleLyrics ? (
            <button
              type="button"
              aria-label="Lyrics"
              aria-pressed={props.isLyricsVisible ?? false}
              className={`${QUIET_CLASS} aria-pressed:text-brand-300`}
              onClick={props.onToggleLyrics}
            >
              <IconMicrophone2 {...ICON} />
            </button>
          ) : null}
          <button
            type="button"
            aria-label={`Queue, ${props.queueCount}`}
            className={QUIET_CLASS}
            onClick={props.onQueue}
          >
            <IconPlaylist {...ICON} />
          </button>
          {props.cast}
        </>
      }
      onSettings={props.onSettings ?? toggleSettings}
      isSettingsOpen={props.isSettingsOpen}
      onFullscreen={props.onFullscreen}
    />
  )
}
