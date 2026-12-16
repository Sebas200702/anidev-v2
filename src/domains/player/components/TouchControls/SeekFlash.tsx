/**
 * SeekFlash — how far the running double tap has moved, on its side.
 *
 * @module domains/player/components/TouchControls/SeekFlash
 */
import type { SeekFlashState } from './use-tap-gesture'

export function SeekFlash({ direction, seconds }: Readonly<SeekFlashState>) {
  return (
    <output
      data-seek-flash
      className={`font-label bg-surface/80 pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 rounded-editorial border-2 border-neutral-50 px-3 py-2 text-sm tracking-[0.1em] text-neutral-50 tabular-nums ${
        direction < 0 ? 'left-[12%]' : 'right-[12%]'
      }`}
    >
      {direction < 0 ? '−' : '+'}
      {seconds} s
    </output>
  )
}
