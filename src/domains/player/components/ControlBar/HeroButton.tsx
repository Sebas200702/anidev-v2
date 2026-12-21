/**
 * HeroButton — the big play / pause button that opens every player's bar.
 *
 * @module domains/player/components/ControlBar/HeroButton
 */
import { PlayPauseGlyph } from '@player/components/music-mode-toggle/PlayPauseGlyph'
import type { PlaybackStatus } from '@player/types'
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from '@tabler/icons-react'

const heroLabel = (status: PlaybackStatus) => {
  if (status === 'loading') return 'Loading'
  return status === 'playing' ? 'Pause' : 'Play'
}

/** Props of {@link HeroButton}. */
export interface HeroButtonProps {
  status: PlaybackStatus
  onToggle: () => void
  /** Waiting for data (music buffering or switching): a ring, still clickable. */
  isBusy?: boolean
}

export function HeroButton({
  status,
  onToggle,
  isBusy,
}: Readonly<HeroButtonProps>) {
  return (
    <button
      type="button"
      aria-label={heroLabel(status)}
      aria-busy={status === 'loading' || isBusy === true}
      onClick={onToggle}
      className="focus-visible:outline-focus bg-neutral-50 text-surface shadow-hard aria-busy:bg-surface-raised grid size-14 shrink-0 cursor-pointer place-items-center rounded-editorial border-2 border-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 max-sm:size-10 max-sm:shadow-hard-sm aria-busy:text-neutral-50"
    >
      <PlayPauseGlyph
        isPlaying={status === 'playing'}
        isBusy={isBusy}
        className="size-6"
      />
    </button>
  )
}
