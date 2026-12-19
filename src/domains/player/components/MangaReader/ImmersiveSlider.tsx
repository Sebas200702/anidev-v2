/**
 * ImmersiveSlider — the thin page slider of the fullscreen reader.
 *
 * @module domains/player/components/MangaReader/ImmersiveSlider
 * @remarks
 * 4px track, `brand-700` fill growing from the right in RTL, 14px thumb
 * (mockup FIG. 09). A `role="slider"` with direction-aware arrow keys.
 */
import type { ReadingDirection } from '@player/engines/manga'
import { pageSliderProps } from '@player/components/shared/page-slider'

/** Props of {@link ImmersiveSlider}. */
export interface ImmersiveSliderProps {
  /** Zero-based page. */
  position: number
  total: number
  direction: ReadingDirection
  onSeek: (page: number) => void
}

/** Page seek slider. */
export function ImmersiveSlider(props: Readonly<ImmersiveSliderProps>) {
  const { position, total, direction, onSeek } = props
  const isRtl = direction === 'rtl'
  const percent = total === 0 ? 0 : ((position + 1) / total) * 100
  return (
    <div
      {...pageSliderProps({
        position,
        total,
        isRtl,
        onSeek,
        rectOf: (event) => event.currentTarget.getBoundingClientRect(),
      })}
      className="focus-visible:outline-focus relative flex h-4 cursor-pointer touch-none items-center focus-visible:-outline-offset-2 focus-visible:outline-2"
    >
      <i className="absolute inset-x-0 h-1 bg-veil/30" />
      <i
        style={{ width: `${percent}%` }}
        className="bg-brand-700 absolute inset-y-1.5 start-0"
      />
      <i
        aria-hidden="true"
        style={{ insetInlineStart: `${percent}%` }}
        className="pointer-events-none absolute size-3.5 -translate-x-1/2 rounded-full bg-neutral-50 shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-shade)_40%,transparent)] rtl:translate-x-1/2"
      />
    </div>
  )
}
