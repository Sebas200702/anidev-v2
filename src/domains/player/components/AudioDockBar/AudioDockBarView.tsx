/**
 * AudioDockBarView — the docked music bar, presentational.
 *
 * @module domains/player/components/AudioDockBar/AudioDockBarView
 * @remarks
 * The shared `ControlBar`, as the music figures draw it: play, times around
 * the timeline (with the loop markers), previous, next, volume │ lyrics,
 * queue, gear, cast, fullscreen; the meta line (`Artist — Song` and
 * `OP · Series / Next · Title`) below; failures and the sleep warning on
 * the frame. View as, version, quality, sound, sleep timer and loop live
 * in the settings aside — picking Video there again retries a failed video.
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
  /** Passing notice, shown on the frame (a failure, the sleep warning). */
  detail?: string
  /** Right side of the meta line (`OP · Series / Next · Title`). */
  summary?: string
  queueCount: number
  /** Lyrics toggle; omitted in video mode. */
  isLyricsVisible?: boolean
  onToggleLyrics?: () => void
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
  /** Something follows the current item (default `true`). */
  canNext?: boolean
  onToggleMute: () => void
  onQueue: () => void
  /** Shows the fullscreen button (karaoke / video fullscreen). */
  onFullscreen?: () => void
  onSettings?: () => void
  isSettingsOpen?: boolean
}

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

export function AudioDockBarView(props: Readonly<AudioDockBarViewProps>) {
  const isLoading = props.status === 'loading'
  const item = props.artist ? `${props.artist} — ${props.title}` : props.title
  return (
    <ControlBar
      dataName="audio-dock-bar"
      hero={<HeroButton status={props.status} onToggle={props.onToggle} />}
      position={props.positionLabel}
      duration={props.durationLabel}
      timeline={
        <Timeline
          position={props.position}
          duration={props.duration}
          overlay={props.timelineOverlay}
          onSeek={props.onSeek}
        />
      }
      transport={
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
            disabled={props.canNext === false}
            className={QUIET_CLASS}
            onClick={props.onNext}
          >
            <IconPlayerSkipForwardFilled {...ICON} />
          </button>
          <span className="max-sm:hidden">
            <VolumeControl
              isMuted={props.isMuted}
              volume={props.volume}
              onToggleMute={props.onToggleMute}
              onVolume={props.onVolume}
            />
          </span>
        </>
      }
      beforeGear={
        <>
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
            className={`${QUIET_CLASS} lg:hidden`}
            onClick={props.onQueue}
          >
            <IconPlaylist {...ICON} />
          </button>
        </>
      }
      afterGear={
        props.cast ? (
          <span className="max-sm:hidden">{props.cast}</span>
        ) : undefined
      }
      meta={{ item, summary: props.summary }}
      notice={isLoading ? 'Loading…' : props.detail}
      onSettings={props.onSettings ?? toggleSettings}
      isSettingsOpen={props.isSettingsOpen}
      onFullscreen={props.onFullscreen}
    />
  )
}
