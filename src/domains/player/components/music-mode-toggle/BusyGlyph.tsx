/**
 * BusyGlyph — the spinner a play/pause button shows while the music waits.
 *
 * @module domains/player/components/music-mode-toggle/BusyGlyph
 * @remarks Same ring icon as the loading spinner; static under reduced motion.
 */
import { IconLoader2 } from '@tabler/icons-react'

/** Spinning ring that replaces the pause glyph; sized by `className`. */
export function BusyGlyph({ className }: Readonly<{ className: string }>) {
  return (
    <IconLoader2
      aria-hidden="true"
      data-busy-glyph
      className={`${className} animate-spin motion-reduce:animate-none`}
      strokeWidth={1.75}
    />
  )
}
