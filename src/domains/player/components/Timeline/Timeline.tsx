/**
 * Timeline — the seek slider of the docked player.
 *
 * @module domains/player/components/Timeline/Timeline
 * @remarks
 * A 32px hit area around a 4px track (6px on hover/focus) split into
 * sections separated by 2px gaps. Presentational: it reports the requested
 * position through `onSeek` and owns no playback state. Pointer drag and
 * arrow keys (±5 s, Home/End) both seek.
 */
import { formatClock, formatDuration } from '@player/utils/format-time'
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useRef,
  useState,
} from 'react'

const KEY_STEP_SECONDS = 5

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
}

const clamp = (value: number) => Math.min(Math.max(value, 0), 1)

/** Share (0-1) of a section filled when the playhead is at `ratio`. */
const getFill = (ratio: number, start: number, size: number) =>
  size <= 0 ? 0 : clamp((ratio - start) / size)

/** Seek slider with sectioned track. */
export function Timeline({
  position,
  duration,
  sections = [1],
  skippable = [],
  activeSection,
  label = 'Progress',
  renderPreview,
  overlay,
  onSeek,
}: Readonly<TimelineProps>) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const ratio = duration > 0 ? clamp(position / duration) : 0
  const isSeekable = duration > 0

  const seekTo = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || !isSeekable) return
    onSeek(clamp((clientX - rect.left) / rect.width) * duration)
  }
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    seekTo(event.clientX)
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (renderPreview && rect && rect.width > 0 && isSeekable)
      setHover(clamp((event.clientX - rect.left) / rect.width))
    if (event.buttons === 1) seekTo(event.clientX)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = {
      ArrowLeft: position - KEY_STEP_SECONDS,
      ArrowRight: position + KEY_STEP_SECONDS,
      Home: 0,
      End: duration,
    }[event.key]
    if (target === undefined || !isSeekable) return
    event.preventDefault()
    onSeek(Math.min(Math.max(target, 0), duration))
  }

  let offset = 0
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(position)}
      aria-valuetext={`${formatClock(position)} of ${formatDuration(duration)}`}
      aria-disabled={!isSeekable}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setHover(null)}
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
        className="pointer-events-none absolute top-1/2 left-(--ratio) size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neutral-50"
      />
    </div>
  )
}
