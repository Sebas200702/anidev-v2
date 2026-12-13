/**
 * AudioDockBarDemo — the audio bar with its music tickets, for `/showcase`.
 *
 * @module domains/player/components/AudioDockBar/AudioDockBarDemo
 */
import { MusicTickets } from '@player/components/MusicTickets'
import type { MusicTicketsProps } from '@player/components/MusicTickets'
import { AudioDockBarView } from './AudioDockBarView'
import type { AudioDockBarViewProps } from './AudioDockBarView'

/** Props of {@link AudioDockBarDemo}: the bar plus the tickets' state. */
export type AudioDockBarDemoProps = Omit<
  AudioDockBarViewProps,
  | 'tickets'
  | 'onToggle'
  | 'onSeek'
  | 'onPrevious'
  | 'onNext'
  | 'onToggleMute'
  | 'onQueue'
  | 'onFullscreen'
> & {
  music: Omit<
    MusicTicketsProps,
    | 'onMode'
    | 'onVersion'
    | 'onResolution'
    | 'onCrossfade'
    | 'onToggleLyrics'
    | 'onToggleNormalize'
  >
}

const noop = () => {}

/** Audio bar with inert callbacks. */
export function AudioDockBarDemo({ music, ...bar }: AudioDockBarDemoProps) {
  return (
    <AudioDockBarView
      {...bar}
      onToggle={noop}
      onSeek={noop}
      onPrevious={noop}
      onNext={noop}
      onToggleMute={noop}
      onQueue={noop}
      onFullscreen={noop}
      tickets={
        <MusicTickets
          {...music}
          onMode={noop}
          onVersion={noop}
          onResolution={noop}
          onCrossfade={noop}
          onToggleLyrics={noop}
          onToggleNormalize={noop}
          queueCount={bar.queueCount}
          onQueue={noop}
        />
      }
    />
  )
}
