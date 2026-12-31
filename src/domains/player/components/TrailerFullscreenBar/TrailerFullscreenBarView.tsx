/**
 * TrailerFullscreenBarView — compact control row over the fullscreen trailer.
 *
 * @module domains/player/components/TrailerFullscreenBar/TrailerFullscreenBarView
 * @remarks
 * The fullscreen variant of the trailer bar (shared-patterns 15.6): one row
 * over a bottom scrim with play, mute, the time │ the settings gear, "Open
 * on YouTube" and the way out of fullscreen, above the timeline. Presentational; the connected
 * wrapper hides it three seconds after the last pointer movement while the
 * trailer plays.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { ReactNode } from 'react'
import { SettingsGear } from '@player/components/ControlBar'
import { FullscreenQueueButton } from '@player/components/EpisodeFullscreenBar/FullscreenQueueButton'
import { Timeline } from '@player/components/Timeline'
import type { PlaybackStatus } from '@player/types'
import {
  IconExternalLink,
  IconMinimize,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconVolume,
  IconVolumeOff,
} from '@tabler/icons-react'

/** Props of {@link TrailerFullscreenBarView}. */
export interface TrailerFullscreenBarViewProps {
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  isMuted: boolean
  youtubeUrl: string
  /** Fades the bar out (the viewer is idle). */
  isHidden: boolean
  onToggle: () => void
  onSeek: (seconds: number) => void
  onToggleMute: () => void
  onFullscreen: () => void
  /** The queue popover is showing. */
  isQueueOpen?: boolean
  onQueue?: () => void
  /** The queue panel, rendered next to the bar while open. */
  queuePanel?: ReactNode
}

const BUTTON =
  'focus-visible:outline-focus grid size-11 cursor-pointer place-items-center rounded-editorial text-neutral-50 transition-colors hover:bg-veil/10 focus-visible:-outline-offset-2 focus-visible:outline-2 aria-pressed:text-editorial-ink'

const ICON = { className: 'size-5', strokeWidth: 2, 'aria-hidden': true }

/** Fullscreen control row. */
export function TrailerFullscreenBarView(
  props: Readonly<TrailerFullscreenBarViewProps>
) {
  const isPlaying = props.status === 'playing'
  return (
    <>
      <div
        data-player-region
        data-hidden={props.isHidden}
        data-fullscreen-bar
        className="from-shade/85 pointer-events-auto absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-linear-to-t from-40% to-transparent px-4 pt-10 pb-2 transition-opacity duration-150 data-[hidden=true]:pointer-events-none data-[hidden=true]:opacity-0 motion-reduce:transition-none max-sm:px-3"
      >
        <Timeline
          position={props.position}
          duration={props.duration}
          onSeek={props.onSeek}
        />
        <div className="flex h-11 items-center gap-0.5">
          <button
            type="button"
            aria-label={isPlaying ? clientText('Pause') : clientText('Play')}
            className={BUTTON}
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
            aria-label={
              props.isMuted ? clientText('Unmute') : clientText('Mute')
            }
            aria-pressed={props.isMuted}
            className={BUTTON}
            onClick={props.onToggleMute}
          >
            {props.isMuted ? (
              <IconVolumeOff {...ICON} />
            ) : (
              <IconVolume {...ICON} />
            )}
          </button>
          <span className="font-label mx-3 truncate text-xs text-neutral-200 tabular-nums">
            {props.positionLabel}{' '}
            <span className="text-neutral-400">/ {props.durationLabel}</span>
          </span>
          <span
            aria-hidden="true"
            data-bar-divider
            className="bg-veil/25 mx-1 ml-auto h-6 w-px"
          />
          <SettingsGear className="size-11!" />
          {props.onQueue ? (
            <FullscreenQueueButton
              isOpen={props.isQueueOpen ?? false}
              className={BUTTON}
              onClick={props.onQueue}
            />
          ) : null}
          <a
            href={props.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={clientText('Open on YouTube')}
            className={BUTTON}
          >
            <IconExternalLink {...ICON} />
          </a>
          <button
            type="button"
            aria-label={clientText('Exit fullscreen')}
            className={BUTTON}
            onClick={props.onFullscreen}
          >
            <IconMinimize {...ICON} />
          </button>
        </div>
      </div>
      {props.queuePanel}
    </>
  )
}
