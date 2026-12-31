/**
 * EpisodeFullscreenBarView — compact icon row over the picture, fullscreen.
 *
 * @module domains/player/components/EpisodeFullscreenBar/EpisodeFullscreenBarView
 * @remarks
 * The fullscreen variant of the docked bar (shared-patterns 15.6): the same
 * controls in one row over a bottom scrim — play, previous, next, volume,
 * time │ gear, cast, queue, picture in picture, exit — hidden three seconds
 * after the last pointer movement while playing. Settings open the aside,
 * which portals into the fullscreen element.
 */
import { clientText } from '@shared/i18n/translate/client'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { Timeline } from '@player/components/Timeline'
import { SettingsGear } from '@player/components/ControlBar'
import type { EpisodeDockBarViewProps } from '@player/components/EpisodeDockBar'
import {
  IconArrowsMinimize,
  IconPictureInPicture,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
} from '@tabler/icons-react'
import type { ReactNode } from 'react'
import { VolumeControl } from '@player/components/VolumeControl'
import { FullscreenQueueButton } from './FullscreenQueueButton'

/** Props of {@link EpisodeFullscreenBarView}. */
export interface EpisodeFullscreenBarViewProps extends Omit<
  EpisodeDockBarViewProps,
  'tickets'
> {
  /** Fades the bar out (the viewer is idle). */
  isHidden: boolean
  /** The queue popover is showing. */
  isQueueOpen?: boolean
  onQueue?: () => void
  /** The queue panel, rendered next to the bar while open. */
  queuePanel?: ReactNode
}

/** Fullscreen icon buttons are 44px (shared-patterns 4, icon variant). */
const BUTTON_CLASS = `${QUIET_CLASS} size-11!`

const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

/** Fullscreen control row. */
export function EpisodeFullscreenBarView(
  props: Readonly<EpisodeFullscreenBarViewProps>
) {
  const isPlaying = props.status === 'playing'
  return (
    <>
      <div
        data-player-region
        data-fullscreen-bar
        data-hidden={props.isHidden}
        className="from-surface/85 pointer-events-auto absolute inset-x-0 bottom-0 z-30 flex flex-col gap-1 bg-linear-to-t to-transparent px-4 pt-10 pb-2 transition-opacity duration-150 data-[hidden=true]:pointer-events-none data-[hidden=true]:opacity-0 motion-reduce:transition-none max-sm:px-3"
      >
        <Timeline
          position={props.position}
          duration={props.duration}
          sections={props.sections}
          skippable={props.skippable}
          activeSection={props.activeSection}
          renderPreview={props.renderPreview}
          onSeek={props.onSeek}
        />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={isPlaying ? clientText('Pause') : clientText('Play')}
            className={BUTTON_CLASS}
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
            aria-label={clientText('Previous')}
            disabled={!props.canPrevious}
            className={BUTTON_CLASS}
            onClick={props.onPrevious}
          >
            <IconPlayerSkipBackFilled {...ICON} />
          </button>
          <button
            type="button"
            aria-label={clientText('Next')}
            disabled={!props.canNext}
            className={BUTTON_CLASS}
            onClick={props.onNext}
          >
            <IconPlayerSkipForwardFilled {...ICON} />
          </button>
          <VolumeControl
            isMuted={props.isMuted}
            volume={props.volume}
            onToggleMute={props.onToggleMute}
            onVolume={props.onVolume}
            buttonClassName={BUTTON_CLASS}
          />
          <span className="font-label mx-2 truncate text-xs text-neutral-200 tabular-nums">
            {props.positionLabel}{' '}
            <span className="text-neutral-400">/ {props.durationLabel}</span>
          </span>
          <span
            aria-hidden="true"
            data-bar-divider
            className="bg-border-strong mx-1 ml-auto h-6 w-px"
          />
          <SettingsGear className="size-11!" />
          {props.cast}
          {props.onQueue ? (
            <FullscreenQueueButton
              isOpen={props.isQueueOpen === true}
              className={BUTTON_CLASS}
              onClick={props.onQueue}
            />
          ) : null}
          <button
            type="button"
            aria-label={clientText('Picture in picture')}
            disabled={!props.canPip}
            className={`${BUTTON_CLASS} max-sm:hidden`}
            onClick={props.onPip}
          >
            <IconPictureInPicture {...ICON} />
          </button>
          <button
            type="button"
            aria-label={clientText('Exit fullscreen')}
            className={BUTTON_CLASS}
            onClick={props.onFullscreen}
          >
            <IconArrowsMinimize {...ICON} />
          </button>
        </div>
      </div>
      {props.queuePanel}
    </>
  )
}
