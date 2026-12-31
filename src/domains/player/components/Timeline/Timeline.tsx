/**
 * Timeline — the seek slider of the docked player.
 *
 * @module domains/player/components/Timeline/Timeline
 * @remarks
 * A 32px hit area around a 4px track (6px on hover/focus) split into
 * sections separated by 2px gaps. Presentational: it reports the requested
 * position through `onSeek` and owns no playback state. Pointer drag and
 * arrow keys (±5 s, Home/End) both seek.
 *
 * A drag only moves the playhead locally; the seek is committed once, on
 * release, because every seek aborts the in-flight media range requests and
 * a burst of them gets throttled upstream. A press without movement is a
 * click and seeks on release. A cancelled gesture (`pointercancel`, or the
 * capture lost before `pointerup`) reverts to the real position instead of
 * seeking.
 */
import { clientText } from '@shared/i18n/translate/client'
import { formatClock, formatDuration } from '@player/utils/format-time'
import type { ReactNode } from 'react'
import { getFill, useTimelineSeek } from './useTimelineSeek'

/** Props of {@link Timeline}. */
export interface TimelineProps {
  position: number
  duration: number
  /** Fractions of the track per section; they should add up to 1. */
  sections?: readonly number[]
  /** Indices of sections that can be skipped (faint accent base). */
  skippable?: readonly number[]
  /** Index of the section that holds the playhead (accent fill). */
  activeSection?: number
  label?: string
  /** Bubble content for the position under the pointer (E10). */
  renderPreview?: (seconds: number) => ReactNode
  /** Extra layers over the track (loop markers); positioned by track percentage. */
  overlay?: ReactNode
  onSeek: (seconds: number) => void
  /** In a room: this person may not move it; the press asks instead. */
  isLocked?: boolean
}

/** Seek slider with sectioned track. */
export function Timeline({
  position,
  duration,
  sections = [1],
  skippable = [],
  activeSection,
  label = clientText('Progress'),
  renderPreview,
  overlay,
  onSeek,
  isLocked = false,
}: Readonly<TimelineProps>) {
  const {
    trackRef,
    hover,
    ratio,
    isSeekable,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onKeyDown,
    cancelDrag,
    leaveHover,
  } = useTimelineSeek({ position, duration, renderPreview, onSeek })

  let offset = 0
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={isLocked ? `${label}, locked for you` : label}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(position)}
      aria-valuetext={clientText('{position} of {duration}', {
        position: formatClock(position),
        duration: formatDuration(duration),
      })}
      aria-disabled={!isSeekable}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={cancelDrag}
      onLostPointerCapture={cancelDrag}
      onPointerLeave={leaveHover}
      onKeyDown={onKeyDown}
      className="group/timeline focus-visible:outline-focus relative flex h-8 min-w-0 flex-1 cursor-pointer touch-none items-center focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <div
        ref={trackRef}
        className="flex h-1 w-full gap-0.5 transition-[height] duration-150 group-hover/timeline:h-1.5 group-focus-visible/timeline:h-1.5"
      >
        {sections.map((size, index) => {
          const fill = getFill(ratio, offset, size)
          offset += size
          const isActive = index === activeSection
          return (
            <div
              key={offset}
              style={{ flexGrow: size, '--fill': `${fill * 100}%` } as never}
              className={`relative min-w-0 basis-0 ${
                skippable.includes(index) ? 'bg-brand-300/30' : 'bg-neutral-700'
              }`}
            >
              <i
                className={`absolute inset-y-0 left-0 w-(--fill) ${
                  isActive ? 'bg-brand-300' : 'bg-brand-600'
                }`}
              />
            </div>
          )
        })}
      </div>
      {overlay}
      {renderPreview && hover !== null ? (
        <div
          aria-hidden="true"
          style={{ '--hover': `${hover * 100}%` } as never}
          className="pointer-events-none absolute bottom-full left-[clamp(5.5rem,var(--hover),calc(100%-5.5rem))] z-20 mb-1 -translate-x-1/2"
        >
          {renderPreview(hover * duration)}
        </div>
      ) : null}
      <i
        aria-hidden="true"
        style={{ '--ratio': `${ratio * 100}%` } as never}
        className={`pointer-events-none absolute top-1/2 left-(--ratio) -translate-x-1/2 -translate-y-1/2 rounded-full ${
          isLocked ? 'size-2 bg-neutral-400' : 'size-4 bg-neutral-50'
        }`}
      />
    </div>
  )
}
