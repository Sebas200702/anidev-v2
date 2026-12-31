/**
 * AudioDockBarView — the docked music bar, presentational.
 *
 * @module domains/player/components/AudioDockBar/AudioDockBarView
 * @remarks
 * The shared `ControlBar`, as the music figures draw it: play, times around
 * the timeline (with the loop markers), previous, next, volume │ lyrics,
 * audio/video, queue, gear, cast, fullscreen; the meta line (`Artist — Song` and
 * `OP · Series / Next · Title`) below; failures and the sleep warning on
 * the frame. Version, quality, sound, sleep timer and loop live
 * in the settings aside — picking Video there again retries a failed video.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  ControlBar,
  HeroButton,
  SkipButtons,
} from '@player/components/ControlBar'
import { Timeline } from '@player/components/Timeline'
import { VolumeControl } from '@player/components/VolumeControl'
import type { RoomAction } from '@player/services/room-session'
import { toggleSettings } from '@player/services/settings-aside'
import type { PlaybackStatus } from '@player/types'
import type { ReactNode } from 'react'
import { DockSongActions } from './DockSongActions'

export interface AudioDockBarViewProps {
  /** Shared actions this person may not do in the room they are in. */
  locked?: readonly RoomAction[]
  title: string
  artist?: string
  status: PlaybackStatus
  /** The music buffers or a mode switch loads: the hero shows a ring. */
  isBusy?: boolean
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  /** What is going on, shown on the frame (a failure, the sleep warning). */
  detail?: string
  /** Right side of the meta line (`OP · Series / Next · Title`). */
  summary?: string
  queueCount: number
  /** Lyrics toggle; omitted in video mode. */
  isLyricsVisible?: boolean
  onToggleLyrics?: () => void
  /** Audio/video toggle; omitted when the item is not a song. */
  onToggleMode?: () => void
  onModeIntent?: () => void
  isVideo?: boolean
  /** `false` once the song is known to have no video. */
  hasVideo?: boolean
  isSwitching?: boolean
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

export function AudioDockBarView(props: Readonly<AudioDockBarViewProps>) {
  const isLoading = props.status === 'loading'
  const item = props.artist ? `${props.artist} — ${props.title}` : props.title
  return (
    <ControlBar
      dataName="audio-dock-bar"
      hero={
        <HeroButton
          status={props.status}
          isBusy={props.isBusy}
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
          overlay={props.timelineOverlay}
          onSeek={props.onSeek}
          isLocked={props.locked?.includes('seek')}
        />
      }
      transport={
        <>
          <SkipButtons
            onPrevious={props.onPrevious}
            onNext={props.onNext}
            canNext={props.canNext}
            isLocked={props.locked?.includes('skip')}
          />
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
      beforeGear={<DockSongActions {...props} />}
      afterGear={
        props.cast ? (
          <span className="max-sm:hidden">{props.cast}</span>
        ) : undefined
      }
      meta={{ item, summary: props.summary }}
      notice={isLoading ? clientText('Loading…') : props.detail}
      onSettings={props.onSettings ?? toggleSettings}
      isSettingsOpen={props.isSettingsOpen}
      onFullscreen={props.onFullscreen}
    />
  )
}
