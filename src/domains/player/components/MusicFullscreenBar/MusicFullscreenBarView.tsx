/**
 * MusicFullscreenBarView — compact control row over the music picture.
 *
 * @module domains/player/components/MusicFullscreenBar/MusicFullscreenBarView
 * @remarks The fullscreen variant of the docked music bar (same overlay pattern as the
 * episode bar, music.html FIG. 03 and 05): timeline over a bottom scrim, then
 * play, previous, next, volume, the time │ lyrics, audio/video, queue, the settings gear,
 * cast and exit — the docked bar's order; hidden after 3 s without movement.
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  MusicModeButton,
  PlayPauseGlyph,
} from '@player/components/music-mode-toggle'
import { QUIET_CLASS } from '@player/components/TicketMenu'
import { SettingsGear } from '@player/components/ControlBar'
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
import type { MusicFullscreenBarViewProps } from './view-types'

export type { MusicFullscreenBarViewProps } from './view-types'
const ICON = { className: 'size-5', strokeWidth: 1.75, 'aria-hidden': true }

/** Fullscreen control row. */
export function MusicFullscreenBarView(
  props: Readonly<MusicFullscreenBarViewProps>
) {
  const isPlaying = props.status === 'playing'
  return (
    <>
      {props.touchActions ? (
        <div
          data-player-region
          data-music-touch-actions
          data-hidden={props.isHidden}
          className="pointer-events-auto absolute top-0 right-0 z-10 flex items-center gap-1 p-2 transition-opacity duration-150 data-[hidden=true]:pointer-events-none data-[hidden=true]:opacity-0 motion-reduce:transition-none"
        >
          {props.touchActions}
        </div>
      ) : null}
      <div
        data-player-region
        data-music-fullscreen-bar
        data-fullscreen-bar
        data-hidden={props.isHidden}
        className="from-shade/85 pointer-events-auto absolute inset-x-0 bottom-0 z-10 flex flex-col gap-1 bg-linear-to-t to-transparent px-4 pt-10 pb-2 transition-opacity duration-150 data-[hidden=true]:pointer-events-none data-[hidden=true]:opacity-0 motion-reduce:transition-none max-sm:px-3"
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
            aria-label={isPlaying ? clientText('Pause') : clientText('Play')}
            aria-busy={props.isBusy || undefined}
            className={QUIET_CLASS}
            onClick={props.onToggle}
          >
            <PlayPauseGlyph
              isPlaying={isPlaying}
              isBusy={props.isBusy}
              className="size-5"
            />
          </button>
          <button
            type="button"
            aria-label={clientText('Previous')}
            className={QUIET_CLASS}
            onClick={props.onPrevious}
          >
            <IconPlayerSkipBackFilled {...ICON} />
          </button>
          <button
            type="button"
            aria-label={clientText('Next')}
            disabled={props.canNext === false}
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
          <span
            aria-hidden="true"
            data-bar-divider
            className="bg-veil/25 mx-1 ml-auto h-6 w-px"
          />
          <button
            type="button"
            aria-label={clientText('Lyrics')}
            aria-pressed={props.isLyricsVisible === true}
            data-on={props.isLyricsVisible === true}
            className={`${QUIET_CLASS} data-[on=true]:border-b-brand-300 data-[on=true]:text-brand-300 border-b-2 border-transparent`}
            onClick={props.onToggleLyrics}
          >
            <IconMicrophone2 {...ICON} />
          </button>
          {props.onToggleMode ? (
            <MusicModeButton
              variant="underline"
              isVideo={props.isVideo ?? false}
              hasVideo={props.hasVideo ?? true}
              isSwitching={props.isSwitching ?? false}
              onToggle={props.onToggleMode}
            />
          ) : null}
          {props.onQueue ? (
            <FullscreenQueueTicket
              count={props.queueCount ?? 0}
              isOpen={props.isQueueOpen === true}
              onClick={props.onQueue}
            />
          ) : null}
          <SettingsGear />
          {props.cast}
          <button
            type="button"
            aria-label={clientText('Exit fullscreen')}
            className={QUIET_CLASS}
            onClick={props.onExit}
          >
            <IconArrowsMinimize {...ICON} />
          </button>
        </div>
      </div>
      {props.queuePanel}
    </>
  )
}
