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
import { clamp01, pageSliderProps } from '@player/components/shared/page-slider'
import { useRef } from 'react'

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
  let start = 0
  const thumbOffset = total === 0 ? 0 : ((position + 1) / total) * 100
  return (
    <div
      {...pageSliderProps({
        position,
        total,
        isRtl,
        onSeek,
        rectOf: () => trackRef.current?.getBoundingClientRect(),
      })}
      className="group/track focus-visible:outline-focus relative flex h-8 min-w-0 flex-1 cursor-pointer touch-none items-center focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <div
        ref={trackRef}
        className="flex h-1 w-full gap-0.5 group-hover/track:h-1.5"
      >
        {sections.map((size) => {
          const filled = clamp01((position + 1 - start) / size)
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
