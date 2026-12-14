/**
 * TrailerDockBarView — the docked trailer bar, presentational.
 *
 * @module domains/player/components/TrailerDockBar/TrailerDockBarView
 * @remarks
 * The shared `ControlBar`: hero play, mono times around the timeline; the
 * meta line (`Trailer — Series`, then the settings summary or a notice);
 * the trailer's own icons — volume and open in YouTube — before the gear
 * and fullscreen. Subtitles, speed and quality live in the settings aside.
 */
import { ControlBar, HeroButton } from '@player/components/ControlBar'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import { VolumeControl } from '@player/components/VolumeControl'
import { toggleSettings } from '@player/services/settings-aside'
import type { PlaybackStatus } from '@player/types'
import { IconBrandYoutube } from '@tabler/icons-react'

export interface TrailerDockBarViewProps {
  title: string
  subtitle?: string
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  /** Passing notice of the meta line. */
  detail?: string
  /** What the settings aside has chosen (`Sub ES / 1× / 1080p`). */
  summary?: string
  youtubeUrl: string
  isMuted: boolean
  /** Volume, 0-1; with `onVolume` it adds the expanding slider. */
  volume?: number
  onVolume?: (volume: number) => void
  onToggle: () => void
  onSeek: (seconds: number) => void
  onToggleMute: () => void
  onFullscreen?: () => void
  onSettings?: () => void
  isSettingsOpen?: boolean
}

const TIME =
  'font-label min-w-11 text-[13px] tracking-[0.06em] tabular-nums max-sm:text-xs'

export function TrailerDockBarView(props: Readonly<TrailerDockBarViewProps>) {
  const item = [props.title, props.subtitle].filter(Boolean).join(' — ')
  return (
    <ControlBar
      dataName="trailer-dock-bar"
      hero={
        <div className="flex h-14 items-center gap-4 max-sm:h-12 max-sm:gap-3">
          <HeroButton status={props.status} onToggle={props.onToggle} />
          <span className={`${TIME} text-neutral-200`}>
            {props.positionLabel}
          </span>
          <Timeline
            position={props.position}
            duration={props.duration}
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
        notice: props.status === 'loading' ? 'Loading…' : props.detail,
      }}
      own={
        <>
          <VolumeControl
            isMuted={props.isMuted}
            volume={props.volume}
            onToggleMute={props.onToggleMute}
            onVolume={props.onVolume}
          />
          <a
            href={props.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open in YouTube"
            title="Open in YouTube"
            className={QUIET_CLASS}
          >
            <IconBrandYoutube
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.75}
            />
          </a>
        </>
      }
      onSettings={props.onSettings ?? toggleSettings}
      isSettingsOpen={props.isSettingsOpen}
      onFullscreen={props.onFullscreen}
    />
  )
}
