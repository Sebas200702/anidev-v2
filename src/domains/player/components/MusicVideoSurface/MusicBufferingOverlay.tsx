/**
 * Spinner over the music video while it loads, stalls or switches.
 *
 * @module domains/player/components/MusicVideoSurface/MusicBufferingOverlay
 * @remarks Same ring as the episode stall, on a dim disc so it reads over a
 * bright frame; it never takes clicks. It stays because the bar fades out while
 * playing, so it is the only cue then.
 */
import { clientText } from '@shared/i18n/translate/client'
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
      aria-label={clientText('Loading')}
      className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
    >
      <span className="bg-shade/60 grid size-20 place-items-center rounded-full max-sm:size-16">
        <LoadingSpinner />
      </span>
    </div>
  )
}
