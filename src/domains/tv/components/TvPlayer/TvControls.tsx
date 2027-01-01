/**
 * TvControls — title, timeline and buttons over the video.
 *
 * @module domains/tv/components/TvPlayer/TvControls
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  IconAdjustmentsHorizontal,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
} from '@tabler/icons-react'
import type { ComponentType } from 'react'
import { TvTimeline, type TvTimelineProps } from './TvTimeline'

export interface TvControlsProps {
  /** Title of the anime. */
  anime?: string
  /** Number and title of the episode. */
  episode: string
  isPlaying: boolean
  timeline: TvTimelineProps
  onToggle: () => void
  /** Missing when there is no such episode. */
  onPrevious?: () => void
  onNext?: () => void
  onSettings: () => void
}

interface ControlProps {
  name: string
  label: string
  icon: ComponentType<{ className?: string }>
  onPress: () => void
  /** Prints the label beside the icon. */
  hasText?: boolean
}

function Control({
  name,
  label,
  icon: Glyph,
  onPress,
  hasText,
}: Readonly<ControlProps>) {
  return (
    <button
      type="button"
      data-tv-control={name}
      aria-label={label}
      onClick={onPress}
      className="font-label rounded-editorial focus:text-surface flex h-10 min-w-10 cursor-pointer items-center justify-center gap-2 px-3 text-xs text-neutral-50 focus:bg-neutral-50"
    >
      <Glyph aria-hidden="true" className="size-5" />
      {hasText ? label : null}
    </button>
  )
}

export function TvControls({
  anime,
  episode,
  isPlaying,
  timeline,
  onToggle,
  onPrevious,
  onNext,
  onSettings,
}: Readonly<TvControlsProps>) {
  return (
    <>
      <div className="from-surface/90 absolute inset-x-0 top-0 bg-linear-to-b to-transparent px-(--tv-safe-x) pt-(--tv-safe-y) pb-16">
        <p className="font-label text-on-surface-muted text-13">{anime}</p>
        <h1 className="font-heading text-22 line-clamp-1 font-bold">
          {episode}
        </h1>
      </div>
      <div className="from-surface/95 pointer-events-auto absolute inset-x-0 bottom-0 flex flex-col gap-3 bg-linear-to-t to-transparent px-(--tv-safe-x) pt-20 pb-(--tv-safe-y)">
        <TvTimeline {...timeline} />
        <div data-tv-zone="row" className="flex items-center gap-2">
          <Control
            name="play"
            label={isPlaying ? clientText('Pause') : clientText('Play')}
            icon={isPlaying ? IconPlayerPauseFilled : IconPlayerPlayFilled}
            onPress={onToggle}
          />
          {onPrevious ? (
            <Control
              name="previous"
              label={clientText('Previous episode')}
              icon={IconPlayerSkipBackFilled}
              onPress={onPrevious}
            />
          ) : null}
          {onNext ? (
            <Control
              name="next"
              label={clientText('Next episode')}
              icon={IconPlayerSkipForwardFilled}
              onPress={onNext}
            />
          ) : null}
          <span className="flex-1" />
          <Control
            name="settings"
            label={clientText('Audio and subtitles')}
            icon={IconAdjustmentsHorizontal}
            onPress={onSettings}
            hasText
          />
        </div>
      </div>
    </>
  )
}
