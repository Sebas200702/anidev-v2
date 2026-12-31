/**
 * TrailerDockBarView — the docked trailer bar, presentational.
 *
 * @module domains/player/components/TrailerDockBar/TrailerDockBarView
 * @remarks
 * The shared `ControlBar`, as the trailer figure draws it: play, times
 * around the timeline, volume │ gear, open in YouTube, fullscreen; the meta
 * line (`Trailer — Series` and `YouTube · 720p / Sub ES / 1×`) below.
 * Subtitles, speed and quality live in the settings aside.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  ControlBar,
  HeroButton,
  SkipButtons,
} from '@player/components/ControlBar'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import { VolumeControl } from '@player/components/VolumeControl'
import type { RoomAction } from '@player/services/room-session'
import { toggleSettings } from '@player/services/settings-aside'
import type { PlaybackStatus } from '@player/types'
import { IconBrandYoutube } from '@tabler/icons-react'

export interface TrailerDockBarViewProps {
  /** Shared actions this person may not do in the room they are in. */
  locked?: readonly RoomAction[]
  /** In a room, the shared queue's previous and next. */
  skip?: { onPrevious: () => void; onNext: () => void; canNext: boolean }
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

export function TrailerDockBarView(props: Readonly<TrailerDockBarViewProps>) {
  const item = [props.title, props.subtitle].filter(Boolean).join(' — ')
  return (
    <ControlBar
      dataName="trailer-dock-bar"
      hero={
        <HeroButton
          status={props.status}
          onToggle={props.onToggle}
          isLocked={props.locked?.includes('play')}
        />
      }
      position={props.positionLabel}
      duration={props.durationLabel}
      timeline={
        <Timeline
          position={props.position}
          duration={props.duration}
          onSeek={props.onSeek}
          isLocked={props.locked?.includes('seek')}
        />
      }
      transport={
        <>
          {props.skip ? (
            <SkipButtons
              {...props.skip}
              isLocked={props.locked?.includes('skip')}
            />
          ) : null}
          <VolumeControl
            isMuted={props.isMuted}
            volume={props.volume}
            onToggleMute={props.onToggleMute}
            onVolume={props.onVolume}
          />
        </>
      }
      afterGear={
        <a
          href={props.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={clientText('Open in YouTube')}
          title={clientText('Open in YouTube')}
          className={QUIET_CLASS}
        >
          <IconBrandYoutube
            aria-hidden="true"
            className="size-5"
            strokeWidth={1.75}
          />
        </a>
      }
      meta={{ item, summary: props.summary }}
      notice={
        props.status === 'loading' ? clientText('Loading…') : props.detail
      }
      onSettings={props.onSettings ?? toggleSettings}
      isSettingsOpen={props.isSettingsOpen}
      onFullscreen={props.onFullscreen}
    />
  )
}
