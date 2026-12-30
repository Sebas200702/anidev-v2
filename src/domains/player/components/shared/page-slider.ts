/**
 * Shared behavior of the manga page sliders (dock timeline, immersive bar).
 *
 * @module domains/player/components/shared/page-slider
 * @remarks
 * Pointer and keyboard seeking plus the slider ARIA attributes, direction
 * aware: in RTL the ratio and the arrow keys flip.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { KeyboardEvent, PointerEvent } from 'react'

/** Clamps a ratio into `[0, 1]`. */
export const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1)

/** Inputs of {@link pageSliderProps}. */
export interface PageSliderOptions {
  /** Zero-based current page. */
  position: number
  total: number
  isRtl: boolean
  onSeek: (page: number) => void
  /** Bounds the pointer position is measured against, if mounted. */
  rectOf: (event: PointerEvent<HTMLDivElement>) => DOMRect | undefined
}

/** Props that make a `div` a direction-aware page seek slider. */
export function pageSliderProps(options: PageSliderOptions) {
  const { position, total, isRtl, onSeek, rectOf } = options
  const seekTo = (event: PointerEvent<HTMLDivElement>) => {
    const rect = rectOf(event)
    if (!rect || rect.width === 0 || total === 0) return
    const ratio = clamp01((event.clientX - rect.left) / rect.width)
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
  return {
    role: 'slider',
    tabIndex: 0,
    'aria-label': clientText('Chapter pages'),
    'aria-valuemin': 1,
    'aria-valuemax': Math.max(total, 1),
    'aria-valuenow': position + 1,
    'aria-valuetext': clientText('Page {page} of {total}', {
      page: position + 1,
      total,
    }),
    dir: isRtl ? 'rtl' : 'ltr',
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId)
      seekTo(event)
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) =>
      event.buttons === 1 && seekTo(event),
    onKeyDown,
  } as const
}
