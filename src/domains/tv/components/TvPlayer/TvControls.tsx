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
import { TvControl } from './TvControl'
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
  /** Missing when there is nothing to choose. */
  onSettings?: () => void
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
          <TvControl
            name="play"
            label={isPlaying ? clientText('Pause') : clientText('Play')}
            icon={isPlaying ? IconPlayerPauseFilled : IconPlayerPlayFilled}
            onPress={onToggle}
          />
          {onPrevious ? (
            <TvControl
              name="previous"
              label={clientText('Previous episode')}
              icon={IconPlayerSkipBackFilled}
              onPress={onPrevious}
            />
          ) : null}
          {onNext ? (
            <TvControl
              name="next"
              label={clientText('Next episode')}
              icon={IconPlayerSkipForwardFilled}
              onPress={onNext}
            />
          ) : null}
          <span className="flex-1" />
          {onSettings ? (
            <TvControl
              name="settings"
              label={clientText('Audio and subtitles')}
              icon={IconAdjustmentsHorizontal}
              onPress={onSettings}
              hasText
            />
          ) : null}
        </div>
      </div>
    </>
  )
}
