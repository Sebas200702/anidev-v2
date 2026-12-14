/**
 * EpisodeDockBarView — the docked episode bar, presentational.
 *
 * @module domains/player/components/EpisodeDockBar/EpisodeDockBarView
 * @remarks
 * The shared `ControlBar`, as the episode figure draws it: play, times
 * around the sectioned timeline, previous, next, volume │ gear, cast,
 * picture in picture, fullscreen; the meta line (`S01 · E07 — Title` and
 * `Audio JA / Sub ES / 1080p / 1×`) below; loading and segment notices on
 * the frame. Language, quality, enhance and speed live in the aside.
 */
import { ControlBar } from '@player/components/ControlBar'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import { VolumeControl } from '@player/components/VolumeControl'
import { toggleSettings } from '@player/services/settings-aside'
import {
  IconPictureInPicture,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
} from '@tabler/icons-react'
import { HeroButton } from '@player/components/ControlBar'
import type { EpisodeDockBarViewProps } from './view-types'

export type { EpisodeDockBarViewProps } from './view-types'

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

/** Docked control block of the current episode. */
export function EpisodeDockBarView(props: Readonly<EpisodeDockBarViewProps>) {
  const isInSkippable =
    props.activeSection !== undefined &&
    props.skippable.includes(props.activeSection)
  return (
    <ControlBar
      dataName="episode-dock-bar"
      hero={<HeroButton status={props.status} onToggle={props.onToggle} />}
      position={props.positionLabel}
      duration={props.durationLabel}
      timeline={
        <Timeline
          position={props.position}
          duration={props.duration}
          sections={props.sections}
          skippable={props.skippable}
          activeSection={props.activeSection}
          renderPreview={props.renderPreview}
          onSeek={props.onSeek}
        />
      }
      transport={
        <>
          <button
            type="button"
            aria-label="Previous"
            disabled={!props.canPrevious}
            className={QUIET_CLASS}
            onClick={props.onPrevious}
          >
            <IconPlayerSkipBackFilled {...ICON} />
          </button>
          <button
            type="button"
            aria-label="Next"
            disabled={!props.canNext}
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
      afterGear={
        <span className="flex items-center gap-0.5 max-sm:hidden">
          {props.cast}
          <button
            type="button"
            aria-label="Picture in picture"
            disabled={!props.canPip}
            className={QUIET_CLASS}
            onClick={props.onPip}
          >
            <IconPictureInPicture {...ICON} />
          </button>
        </span>
      }
      meta={{ item: props.headline, summary: props.summary }}
      notice={props.detail}
      isNoticeAccent={isInSkippable}
      onSettings={props.onSettings ?? toggleSettings}
      isSettingsOpen={props.isSettingsOpen}
      onFullscreen={props.onFullscreen}
    />
  )
}
