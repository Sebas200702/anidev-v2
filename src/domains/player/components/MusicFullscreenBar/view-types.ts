/**
 * Props of the fullscreen music bar view.
 *
 * @module domains/player/components/MusicFullscreenBar/view-types
 */
import type { PlaybackStatus } from '@player/types'
import type { ReactNode } from 'react'

/** Props of {@link MusicFullscreenBarView}. */
export interface MusicFullscreenBarViewProps {
  status: PlaybackStatus
  position: number
  duration: number
  positionLabel: string
  durationLabel: string
  isMuted: boolean
  /** The music buffers or a mode switch loads: the play button shows a ring. */
  isBusy?: boolean
  /** Volume, 0-1. */
  volume?: number
  /** The lyrics layer is on. */
  isLyricsVisible?: boolean
  /** Fades the bar out (the viewer is idle). */
  isHidden: boolean
  /** Markers drawn over the timeline. */
  timelineOverlay?: ReactNode
  cast?: ReactNode
  /** Touch screens: mode toggle and cast in a top strip, off the crowded row. */
  touchActions?: ReactNode
  /** Tracks in the queue; shows the queue ticket with `onQueue`. */
  queueCount?: number
  isQueueOpen?: boolean
  queuePanel?: ReactNode
  onQueue?: () => void
  onToggle: () => void
  onSeek: (seconds: number) => void
  onPrevious: () => void
  onNext: () => void
  /** Something follows the current item (default `true`). */
  canNext?: boolean
  onToggleMute: () => void
  onVolume: (volume: number) => void
  onToggleLyrics: () => void
  /** Audio/video toggle; hidden without it. */
  onToggleMode?: () => void
  isVideo?: boolean
  hasVideo?: boolean
  isSwitching?: boolean
  onExit: () => void
}
