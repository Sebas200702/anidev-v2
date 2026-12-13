/**
 * PageTrack — the chapter's sectioned timeline, in pages.
 *
 * @module domains/player/components/MangaDockBar/PageTrack
 * @remarks
 * One section per page (per spread in double mode), 2px gaps. It follows the
 * reading direction: in RTL the fill grows from the right and the keys flip.
 * Presentational; it reports the requested page through `onSeek`.
 */
import type { ReadingDirection } from '@player/engines/manga'
import { type KeyboardEvent, type PointerEvent, useRef } from 'react'

/** Props of {@link PageTrack}. */
export interface PageTrackProps {
  /** Page count of each section. */
  sections: readonly number[]
  /** Zero-based first page on screen. */
  position: number
  total: number
  direction: ReadingDirection
  onSeek: (page: number) => void
}

const clamp = (value: number) => Math.min(Math.max(value, 0), 1)

/** Seek slider over the pages of a chapter. */
export function PageTrack({
  sections,
  position,
  total,
  direction,
  onSeek,
}: Readonly<PageTrackProps>) {
  const trackRef = useRef<HTMLDivElement>(null)
  const isRtl = direction === 'rtl'
  const seekTo = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || total === 0) return
    const ratio = clamp((clientX - rect.left) / rect.width)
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
  let start = 0
  const thumbOffset = total === 0 ? 0 : ((position + 1) / total) * 100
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
      onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        seekTo(event.clientX)
      }}
      onPointerMove={(event) => event.buttons === 1 && seekTo(event.clientX)}
      onKeyDown={onKeyDown}
      className="group/track focus-visible:outline-focus relative flex h-8 min-w-0 flex-1 cursor-pointer touch-none items-center focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <div
        ref={trackRef}
        className="flex h-1 w-full gap-0.5 group-hover/track:h-1.5"
      >
        {sections.map((size) => {
          const filled = clamp((position + 1 - start) / size)
          const key = start
          const isCurrent = position >= start && position < start + size
          start += size
          return (
            <div
              key={key}
              style={{ flexGrow: size, '--fill': `${filled * 100}%` } as never}
              className="relative min-w-0 basis-0 bg-neutral-700"
            >
              {isCurrent ? (
                <i className="bg-brand-300/30 absolute inset-x-0 -inset-y-0.5" />
              ) : null}
              <i className="bg-brand-600 absolute inset-y-0 start-0 w-(--fill)" />
            </div>
          )
        })}
      </div>
      <i
        aria-hidden="true"
        style={{ insetInlineStart: `${thumbOffset}%` }}
        className="pointer-events-none absolute top-1/2 -ms-2 size-4 -translate-y-1/2 rounded-full bg-neutral-50"
      />
    </div>
  )
}
