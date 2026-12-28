/**
 * KaraokeTransport — previous, play/pause and next under the sheet timeline.
 *
 * @module domains/player/components/KaraokeSheet/KaraokeTransport
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
} from '@tabler/icons-react'
import type { PlaybackStatus } from '@player/types'

const BIG =
  'focus-visible:outline-focus grid size-14 cursor-pointer place-items-center rounded-editorial text-neutral-50 hover:bg-veil/10 focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent'

/** Props of {@link KaraokeTransport}. */
export interface KaraokeTransportProps {
  status: PlaybackStatus
  /** Something follows the current item (default `true`). */
  canNext?: boolean
  onPrevious: () => void
  onToggle: () => void
  onNext: () => void
}

/** Big transport buttons of the sheet. */
export function KaraokeTransport({
  status,
  canNext,
  onPrevious,
  onToggle,
  onNext,
}: Readonly<KaraokeTransportProps>) {
  const isPlaying = status === 'playing'
  return (
    <div className="flex items-center justify-between">
      <button
        type="button"
        aria-label={clientText('Previous')}
        className={BIG}
        onClick={onPrevious}
      >
        <IconPlayerSkipBackFilled aria-hidden="true" className="size-7" />
      </button>
      <button
        type="button"
        aria-label={isPlaying ? clientText('Pause') : clientText('Play')}
        className={BIG}
        onClick={onToggle}
      >
        {isPlaying ? (
          <IconPlayerPauseFilled aria-hidden="true" className="size-8" />
        ) : (
          <IconPlayerPlayFilled aria-hidden="true" className="size-8" />
        )}
      </button>
      <button
        type="button"
        aria-label={clientText('Next')}
        disabled={canNext === false}
        className={BIG}
        onClick={onNext}
      >
        <IconPlayerSkipForwardFilled aria-hidden="true" className="size-7" />
      </button>
    </div>
  )
}
