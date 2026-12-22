/**
 * Props of the presentational episode bar.
 *
 * @module domains/player/components/EpisodeDockBar/view-types
 */
import type { RoomAction } from '@player/services/room-session'
import type { PlaybackStatus } from '@player/types'
import type { ReactNode } from 'react'
import type { EpisodeTicketsProps } from './settings-models'

/** Props of {@link EpisodeDockBarView}. */
export interface EpisodeDockBarViewProps {
  /** Shared actions this person may not do in the room they are in. */
  locked?: readonly RoomAction[]
  headline: string
  /** Passing notice of the meta line: loading, segment jump, next episode. */
  detail?: string
  /** What the settings aside has chosen (`Audio JA / Sub ES / 1080p / 1×`). */
  summary?: string
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  sections: readonly number[]
  skippable: readonly number[]
  activeSection?: number
  /** Settings models: the aside's episode tree and the fullscreen tickets. */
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
  /** The gear: toggles the settings aside. */
  onSettings?: () => void
  isSettingsOpen?: boolean
  /** The cast button, placed before picture in picture; omitted in showcases. */
  cast?: ReactNode
}
