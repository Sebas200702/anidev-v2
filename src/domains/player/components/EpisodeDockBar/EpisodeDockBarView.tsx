/**
 * EpisodeDockBarView — the docked episode bar, presentational.
 *
 * @module domains/player/components/EpisodeDockBar/EpisodeDockBarView
 * @remarks
 * Shared-patterns 15.6 (v11): hero play, mono times around the sectioned
 * timeline, a metadata line, the ticket row and a quiet icon group. No panel
 * fill: it sits on the page surface under the video, in the player column.
 */
import { PrefsButton } from '@player/components/PrefsPanel/PrefsButton'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import type { PlaybackStatus } from '@player/types'
import {
  IconArrowsMaximize,
  IconPictureInPicture,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
} from '@tabler/icons-react'
import { VolumeControl } from '@player/components/VolumeControl'
import { EpisodeTickets } from './EpisodeTickets'
import { QueueButton } from './QueueButton'
import type { EpisodeDockBarViewProps } from './view-types'

export type { EpisodeDockBarViewProps } from './view-types'

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

const heroLabel = (status: PlaybackStatus) => {
  if (status === 'loading') return 'Loading'
  return status === 'playing' ? 'Pause' : 'Play'
}

/** Docked control block of the current episode. */
export function EpisodeDockBarView(props: Readonly<EpisodeDockBarViewProps>) {
  const { status } = props
  const isBusy = status === 'loading'
  const isInSkippable =
    props.activeSection !== undefined &&
    props.skippable.includes(props.activeSection)
  return (
    <div className="@container flex flex-col gap-3" data-episode-dock-bar>
      <div className="flex h-14 items-center gap-4 max-sm:h-12 max-sm:gap-3">
        <button
          type="button"
          aria-label={heroLabel(status)}
          aria-busy={isBusy}
          onClick={props.onToggle}
          className="focus-visible:outline-focus bg-neutral-50 text-surface shadow-hard aria-busy:bg-surface-raised grid size-14 shrink-0 cursor-pointer place-items-center rounded-editorial border-2 border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 max-sm:size-12 aria-busy:text-neutral-50"
        >
          {status === 'playing' ? (
            <IconPlayerPauseFilled aria-hidden="true" className="size-6" />
          ) : (
            <IconPlayerPlayFilled aria-hidden="true" className="size-6" />
          )}
        </button>
        <span className="font-label min-w-11 text-[13px] tracking-[0.06em] text-neutral-200 tabular-nums max-sm:text-xs">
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
        <span className="font-label min-w-11 text-right text-[13px] tracking-[0.06em] text-neutral-300 tabular-nums max-sm:text-xs">
          {props.durationLabel}
        </span>
      </div>
      <p className="font-label flex justify-between gap-4 text-xs tracking-[0.2em] uppercase max-sm:text-[10px] max-sm:tracking-[0.14em]">
        <span className="truncate text-neutral-50">{props.headline}</span>
        <span
          className={`truncate ${isInSkippable ? 'text-editorial-ink' : 'text-neutral-400'}`}
          aria-live="polite"
          data-detail
        >
          {props.detail}
        </span>
      </p>
      <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
        <EpisodeTickets {...props.tickets} />
        <span className="ml-auto flex items-center gap-0.5 max-md:mr-[4.5rem]">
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
          <i aria-hidden="true" className="mx-1.5 h-5 w-px bg-neutral-700" />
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
          <QueueButton />
          <PrefsButton />
          <button
            type="button"
            aria-label="Fullscreen"
            className={QUIET_CLASS}
            onClick={props.onFullscreen}
          >
            <IconArrowsMaximize {...ICON} />
          </button>
        </span>
      </div>
    </div>
  )
}
