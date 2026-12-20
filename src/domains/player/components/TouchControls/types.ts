/**
 * Props of the touch controls.
 *
 * @module domains/player/components/TouchControls/types
 */
import type { PlaybackStatus } from '@player/types'
import type { ReactNode } from 'react'

/** Props of {@link TouchControls}: what each kind's fullscreen bar provides. */
export interface TouchControlsProps {
  title: string
  status: PlaybackStatus
  position: number
  duration: number
  /** Timeline sections, as the pointer bar draws them. */
  sections?: readonly number[]
  skippable?: readonly number[]
  activeSection?: number
  renderPreview?: (seconds: number) => ReactNode
  /** Kind-specific icons of the top bar (cast, lyrics, YouTube). */
  actions?: ReactNode
  /** Adds an unmute button; phones set the volume with their own keys. */
  isMuted?: boolean
  onToggleMute?: () => void
  /** The queue panel, rendered over the controls while open. */
  queuePanel?: ReactNode
  isQueueOpen?: boolean
  onQueue?: () => void
  /** Keeps the controls on screen (a panel is open). */
  isHeld?: boolean
  /**
   * The frame shows its own center (loading, Retry, the resume prompt, the
   * trailer poster): no tap surface, scrim or transport over it.
   */
  hasOwnCenter?: boolean
  /** Music is buffering or switching: the play button shows a ring. */
  isBusy?: boolean
  canPrevious?: boolean
  canNext?: boolean
  onPrevious?: () => void
  onNext?: () => void
  onToggle: () => void
  onSeek: (seconds: number) => void
  onExit: () => void
}
