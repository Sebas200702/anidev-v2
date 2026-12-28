/**
 * Centered play/pause button over the episode frame.
 *
 * @module domains/player/components/EpisodeOverlay/CenterPlay
 * @remarks
 * One continuous element (see {@link createCenterSequence}): while paused it
 * shows Play; when playback starts the same button swaps its glyph to Pause,
 * holds, then fades out and is unmounted; pausing brings it back showing
 * Play. While leaving it never takes clicks. The ask-to-resume prompt has its
 * own centered play, so this one steps aside (`isHidden`).
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from '@tabler/icons-react'
import { useCenterSequence } from './use-center-sequence'

/** Primary button of DESIGN.md, icon-only: 56px, 44px on narrow screens. */
export const CENTER_BUTTON_CLASS =
  'button-primary pointer-events-auto size-14 cursor-pointer p-0! active:translate-x-0.5 active:translate-y-0.5 active:shadow-none max-sm:size-11'

/** Props of {@link CenterPlay}. */
export interface CenterPlayProps {
  /** `true` while the item is paused (or idle, ended). */
  isPaused: boolean
  /** `true` when another centered control owns the frame. */
  isHidden?: boolean
  /** Toggles playback: the button keeps working while it morphs. */
  onToggle: () => void
}

/** Centered round-square button with its swap and fade sequence. */
export function CenterPlay({
  isPaused,
  isHidden,
  onToggle,
}: Readonly<CenterPlayProps>) {
  const phase = useCenterSequence(isPaused)
  if (isHidden || phase === 'hidden') return null
  const isLeaving = phase === 'leaving'
  const Glyph = isPaused ? IconPlayerPlayFilled : IconPlayerPauseFilled
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <button
        type="button"
        data-center-play
        data-phase={phase}
        aria-label={isPaused ? clientText('Play') : clientText('Pause')}
        tabIndex={isLeaving ? -1 : undefined}
        onClick={onToggle}
        className={`${CENTER_BUTTON_CLASS} transition-opacity duration-200 ${
          isLeaving ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        <Glyph
          key={isPaused ? 'play' : 'pause'}
          aria-hidden="true"
          className="animate-center-swap size-7 motion-reduce:animate-none"
        />
      </button>
    </div>
  )
}
