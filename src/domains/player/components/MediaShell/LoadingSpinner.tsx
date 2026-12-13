/**
 * Buffering ring centered over the frame.
 *
 * @module domains/player/components/MediaShell/LoadingSpinner
 * @remarks
 * Same 56px footprint as the centered play button (44px on narrow screens),
 * so it replaces the play glyph in place while buffering. Reduced motion
 * keeps a static ring.
 */
import { IconLoader2 } from '@tabler/icons-react'

/** Footprint and stroke of the ring. */
export const SPINNER_CLASS =
  'size-14 animate-spin text-neutral-50 motion-reduce:animate-none max-sm:size-11'

/** Decorative ring; the "Loading…" label next to it is the status. */
export function LoadingSpinner() {
  return (
    <IconLoader2
      aria-hidden="true"
      className={SPINNER_CLASS}
      strokeWidth={1.3}
    />
  )
}
