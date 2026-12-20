/**
 * Spinner over the music video while it loads, stalls or switches.
 *
 * @module domains/player/components/MusicVideoSurface/MusicBufferingOverlay
 * @remarks Same ring as the episode stall; it never takes clicks.
 */
import { LoadingSpinner } from '@player/components/MediaShell/LoadingSpinner'
import type { MusicSession } from '@player/engines/audio/session'

/** `true` while the music element waits for data or a switch loads. */
export const isMusicBusy = (
  state: Pick<MusicSession, 'isBuffering' | 'isSwitching'>
): boolean => state.isBuffering || state.isSwitching

/** Centered ring, or nothing when not busy. */
export function MusicBufferingOverlay({
  isBusy,
}: Readonly<{ isBusy: boolean }>) {
  if (!isBusy) return null
  return (
    <div
      data-music-buffering
      role="status"
      aria-label="Loading"
      className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
    >
      <LoadingSpinner />
    </div>
  )
}
