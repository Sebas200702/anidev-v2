/**
 * Props of the presentational episode bar.
 *
 * @module domains/player/components/EpisodeDockBar/view-types
 */
import type { PlaybackStatus } from '@player/types'
import type { ReactNode } from 'react'
import type { EpisodeTicketsProps } from './EpisodeTickets'

/** Props of {@link EpisodeDockBarView}. */
export interface EpisodeDockBarViewProps {
  headline: string
  /** Right side of the metadata line: state, segment jump or next episode. */
  detail?: string
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  sections: readonly number[]
  skippable: readonly number[]
  activeSection?: number
  tickets: EpisodeTicketsProps
  /** Hover preview bubble of the timeline. */
  renderPreview?: (seconds: number) => ReactNode
  isMuted: boolean
  /** Volume, 0-1; with `onVolume` it adds the expanding slider. */
  volume?: number
  onVolume?: (volume: number) => void
  canPrevious: boolean
  canNext: boolean
  canPip: boolean
  onToggle: () => void
  onSeek: (seconds: number) => void
  onPrevious: () => void
  onNext: () => void
  onToggleMute: () => void
  onPip: () => void
  onFullscreen: () => void
  /** The cast button, placed before picture in picture; omitted in showcases. */
  cast?: ReactNode
}
