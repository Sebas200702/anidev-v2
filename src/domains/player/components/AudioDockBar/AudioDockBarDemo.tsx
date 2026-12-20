/**
 * AudioDockBarDemo — the music bar with no-op handlers, for the showcase.
 *
 * @module domains/player/components/AudioDockBar/AudioDockBarDemo
 */
import {
  AudioDockBarView,
  type AudioDockBarViewProps,
} from './AudioDockBarView'

export type AudioDockBarDemoProps = Omit<
  AudioDockBarViewProps,
  | 'onToggle'
  | 'onSeek'
  | 'onPrevious'
  | 'onNext'
  | 'onToggleMute'
  | 'onQueue'
  | 'onFullscreen'
  | 'onToggleLyrics'
  | 'onToggleMode'
  | 'onSettings'
>

const noop = () => {}

export function AudioDockBarDemo(bar: Readonly<AudioDockBarDemoProps>) {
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
      onToggleLyrics={noop}
      onToggleMode={noop}
      onSettings={noop}
    />
  )
}
