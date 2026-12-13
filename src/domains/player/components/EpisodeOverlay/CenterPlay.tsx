/**
 * Centered play button and play/pause ping over the episode frame.
 *
 * @module domains/player/components/EpisodeOverlay/CenterPlay
 * @remarks
 * While paused a round play button keeps the frame from feeling empty; while
 * playing nothing stays on screen. Every flip shows a brief glyph (the
 * YouTube-style ping) that is `aria-hidden` and never takes pointer events.
 * The ask-to-resume prompt renders its own centered play, so this one steps
 * aside (`isHidden`) and there is never more than one.
 */
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
} from '@tabler/icons-react'
import type { Ping } from './use-center-ping'

/** Props of {@link CenterPlay}. */
export interface CenterPlayProps {
  /** `true` while the item is paused (or idle, ended): shows the button. */
  isPaused: boolean
  /** Glyph of the running ping; the button waits for a pause ping to end. */
  ping?: Ping
  /** Changes on every flip so the animation restarts. */
  pingKey?: number
  /** `true` when another centered control owns the frame. */
  isHidden?: boolean
  onPlay: () => void
}

/** Primary button of DESIGN.md, icon-only: 56px, 44px on narrow screens. */
export const CENTER_BUTTON_CLASS =
  'button-primary pointer-events-auto size-14 cursor-pointer p-0! active:translate-x-0.5 active:translate-y-0.5 active:shadow-none max-sm:size-11'

const PING_CLASS =
  'pointer-events-none absolute flex size-14 items-center justify-center text-neutral-50 animate-center-ping motion-reduce:animate-none max-sm:size-11'

/** Centered round button plus the transient ping. */
export function CenterPlay({
  isPaused,
  ping,
  pingKey = 0,
  isHidden,
  onPlay,
}: CenterPlayProps) {
  if (isHidden) return null
  const isButtonShown = isPaused && ping !== 'pause'
  const Glyph = ping === 'pause' ? IconPlayerPauseFilled : IconPlayerPlayFilled
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      {isButtonShown ? (
        <button
          type="button"
          data-center-play
          aria-label="Play"
          onClick={onPlay}
          className={CENTER_BUTTON_CLASS}
        >
          <IconPlayerPlayFilled aria-hidden="true" className="size-7" />
        </button>
      ) : null}
      {ping ? (
        <span
          key={pingKey}
          data-center-ping={ping}
          aria-hidden="true"
          className={PING_CLASS}
        >
          <Glyph aria-hidden="true" className="size-7" />
        </span>
      ) : null}
    </div>
  )
}
