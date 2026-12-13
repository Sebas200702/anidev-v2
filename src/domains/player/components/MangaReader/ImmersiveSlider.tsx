/**
 * ImmersiveSlider — the thin page slider of the fullscreen reader.
 *
 * @module domains/player/components/MangaReader/ImmersiveSlider
 * @remarks
 * 4px track, `brand-700` fill growing from the right in RTL, 14px thumb
 * (mockup FIG. 09). A `role="slider"` with direction-aware arrow keys.
 */
import type { ReadingDirection } from '@player/engines/manga'
import type { KeyboardEvent, PointerEvent } from 'react'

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
  const seekTo = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0 || total === 0) return
    const ratio = Math.min(
      Math.max((event.clientX - rect.left) / rect.width, 0),
      1
    )
    onSeek(Math.min(total - 1, Math.floor((isRtl ? 1 - ratio : ratio) * total)))
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const sign = isRtl ? -1 : 1
    const target = {
      ArrowRight: position + sign,
      ArrowLeft: position - sign,
      Home: 0,
      End: total - 1,
    }[event.key]
    if (target === undefined || total === 0) return
    event.preventDefault()
    onSeek(Math.min(Math.max(target, 0), total - 1))
  }
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Chapter pages"
      aria-valuemin={1}
      aria-valuemax={Math.max(total, 1)}
      aria-valuenow={position + 1}
      aria-valuetext={`Page ${position + 1} of ${total}`}
      dir={isRtl ? 'rtl' : 'ltr'}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        seekTo(event)
      }}
      onPointerMove={(event) => event.buttons === 1 && seekTo(event)}
      onKeyDown={onKeyDown}
      className="focus-visible:outline-focus relative flex h-4 cursor-pointer touch-none items-center focus-visible:-outline-offset-2 focus-visible:outline-2"
    >
      <i className="absolute inset-x-0 h-1 bg-white/30" />
      <i
        style={{ width: `${percent}%` }}
        className="bg-brand-700 absolute inset-y-1.5 start-0"
      />
      <i
        aria-hidden="true"
        style={{ insetInlineStart: `${percent}%` }}
        className="pointer-events-none absolute size-3.5 -translate-x-1/2 rounded-full bg-neutral-50 shadow-[0_0_0_1px_rgb(0_0_0/0.4)] rtl:translate-x-1/2"
      />
    </div>
  )
}
