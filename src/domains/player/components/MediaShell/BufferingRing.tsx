/**
 * Centered ring while a playing episode stalls (seek, network).
 *
 * @module domains/player/components/MediaShell/BufferingRing
 * @remarks
 * The loading cover only covers the initial load and source switches. A stall
 * during playback (`waiting`, readyState under 3) used to show only in the
 * bar text; the ring replaces the centered play glyph in place, without the
 * dimmed cover, and never takes clicks.
 */
import { useEpisodeSession } from '@player/engines/episode/session'
import { usePlaybackStatus } from '@player/stores/use-player-store'
import type { MediaItem } from '@player/types'
import { LoadingSpinner } from './LoadingSpinner'

/** Whether the stall ring shows for this item and state. */
export const isRingShown = (
  kind: MediaItem['kind'] | undefined,
  status: string,
  isBuffering: boolean
): boolean => kind === 'episode' && status === 'playing' && isBuffering

/** Props of {@link BufferingRing}. */
export interface BufferingRingProps {
  /** Kind of the current item. */
  kind: MediaItem['kind'] | undefined
}

/** Ring over the frame while the episode stalls. */
export function BufferingRing({ kind }: Readonly<BufferingRingProps>) {
  const status = usePlaybackStatus()
  const isBuffering = useEpisodeSession((state) => state.isBuffering)
  if (!isRingShown(kind, status, isBuffering)) return null
  return (
    <div
      data-buffering-ring
      className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
    >
      <LoadingSpinner />
    </div>
  )
}
