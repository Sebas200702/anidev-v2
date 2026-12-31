/**
 * MiniProgress — the seekable progress line under the mini-player media.
 *
 * @module domains/player/components/MiniPlayer/MiniProgress
 * @remarks
 * 3px flush line that thickens to 5px on hover, with a 12px pointer hit area
 * (shared-patterns §15.1). Without `onSeek` it is a plain, non-interactive line.
 */
import { clientText } from '@shared/i18n/translate/client'
import type { KeyboardEvent, PointerEvent } from 'react'

/** Props of {@link MiniProgress}. */
export interface MiniProgressProps {
  /** 0-1. */
  progress: number
  onSeek?: (fraction: number) => void
  onSeekBy?: (direction: 1 | -1) => void
}

const toFraction = (event: PointerEvent<HTMLElement>): number | undefined => {
  const { left, width } = event.currentTarget.getBoundingClientRect()
  if (width <= 0) return undefined
  return Math.min(Math.max((event.clientX - left) / width, 0), 1)
}

/** Progress line; a slider while the card can seek. */
export function MiniProgress({
  progress,
  onSeek,
  onSeekBy,
}: Readonly<MiniProgressProps>) {
  const line = (
    <div className="group-hover/mini:h-[5px] h-[3px] bg-neutral-700 transition-[height]">
      <div
        style={{ '--progress': `${progress * 100}%` } as never}
        className="bg-brand-700 h-full w-(--progress)"
      />
    </div>
  )
  if (!onSeek) return line
  const seekTo = (event: PointerEvent<HTMLElement>) => {
    const fraction = toFraction(event)
    if (fraction !== undefined) onSeek(fraction)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    onSeekBy?.(event.key === 'ArrowRight' ? 1 : -1)
  }
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={clientText('Seek')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture?.(event.pointerId)
        seekTo(event)
      }}
      onPointerMove={(event) => {
        if (event.buttons === 1) seekTo(event)
      }}
      onKeyDown={onKeyDown}
      className="focus-visible:outline-focus -my-1 flex min-h-3 cursor-pointer flex-col justify-center py-1 focus-visible:outline-2 focus-visible:-outline-offset-2"
    >
      {line}
    </div>
  )
}
