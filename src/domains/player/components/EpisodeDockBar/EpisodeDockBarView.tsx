/**
 * EpisodeDockBarView — the docked episode bar, presentational.
 *
 * @module domains/player/components/EpisodeDockBar/EpisodeDockBarView
 * @remarks
 * The shared `ControlBar`: hero play, mono times around the sectioned
 * timeline; the meta line (`ANIME · E07 — Title`, then the settings summary
 * or a passing notice); the episode's own icons — previous, next, volume,
 * cast, picture in picture — before the gear and fullscreen. Language,
 * quality, enhance and speed live in the settings aside.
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
const TIME =
  'font-label min-w-11 text-[13px] tracking-[0.06em] tabular-nums max-sm:text-xs'

/** Docked control block of the current episode. */
export function EpisodeDockBarView(props: Readonly<EpisodeDockBarViewProps>) {
  const isInSkippable =
    props.activeSection !== undefined &&
    props.skippable.includes(props.activeSection)
  return (
    <ControlBar
      dataName="episode-dock-bar"
      hero={
        <div className="flex h-14 items-center gap-4 max-sm:h-12 max-sm:gap-3">
          <HeroButton status={props.status} onToggle={props.onToggle} />
          <span className={`${TIME} text-neutral-200`}>
            {props.positionLabel}
          </span>
          <Timeline
            position={props.position}
            duration={props.duration}
            sections={props.sections}
            skippable={props.skippable}
            activeSection={props.activeSection}
            renderPreview={props.renderPreview}
            onSeek={props.onSeek}
          />
          <span className={`${TIME} text-right text-neutral-300`}>
            {props.durationLabel}
          </span>
        </div>
      }
      meta={{
        item: props.headline,
        summary: props.summary,
        notice: props.detail,
        isNoticeAccent: isInSkippable,
      }}
      own={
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
          <VolumeControl
            isMuted={props.isMuted}
            volume={props.volume}
            onToggleMute={props.onToggleMute}
            onVolume={props.onVolume}
          />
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
        </>
      }
      onSettings={props.onSettings ?? toggleSettings}
      isSettingsOpen={props.isSettingsOpen}
      onFullscreen={props.onFullscreen}
    />
  )
}
