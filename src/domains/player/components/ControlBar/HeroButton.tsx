/**
 * HeroButton — the big play / pause button that opens every player's bar.
 *
 * @module domains/player/components/ControlBar/HeroButton
 */
import { clientText } from '@shared/i18n/translate/client'
import { PlayPauseGlyph } from '@player/components/music-mode-toggle/PlayPauseGlyph'
import type { PlaybackStatus } from '@player/types'
import { IconBroadcast } from '@tabler/icons-react'
import { lockedLabel } from './locked'

const heroLabel = (status: PlaybackStatus) => {
  if (status === 'loading') return clientText('Loading')
  return status === 'playing' ? clientText('Pause') : clientText('Play')
}

/** Props of {@link HeroButton}. */
export interface HeroButtonProps {
  status: PlaybackStatus
  onToggle: () => void
  /** Waiting for data (music buffering or switching): a ring, still clickable. */
  isBusy?: boolean
  /** In a room: this person may not play or pause; the press asks instead. */
  isLocked?: boolean
}

const OPEN =
  'bg-neutral-50 text-surface shadow-hard border-neutral-50 aria-busy:bg-surface-raised aria-busy:text-neutral-50 max-sm:shadow-hard-sm'

export function HeroButton({
  status,
  onToggle,
  isBusy,
  isLocked = false,
}: Readonly<HeroButtonProps>) {
  return (
    <button
      type="button"
      aria-label={lockedLabel(heroLabel(status), isLocked)}
      aria-busy={status === 'loading' || isBusy === true}
      onClick={onToggle}
      className={`focus-visible:outline-focus grid size-14 shrink-0 cursor-pointer place-items-center rounded-editorial border-2 focus-visible:outline-2 focus-visible:outline-offset-2 max-sm:size-10 ${
        isLocked
          ? 'bg-surface-raised border-border-strong text-on-surface-muted border-dashed'
          : OPEN
      }`}
    >
      {isLocked ? (
        <IconBroadcast aria-hidden="true" className="size-6" />
      ) : (
        <PlayPauseGlyph
          isPlaying={status === 'playing'}
          isBusy={isBusy}
          className="size-6"
        />
      )}
    </button>
  )
}
