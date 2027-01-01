/**
 * TvTimeline — where the episode is, moved with left and right.
 *
 * @module domains/tv/components/TvPlayer/TvTimeline
 */
import { clientText } from '@shared/i18n/translate/client'
import { formatClock } from '@player/utils/format-time'

export interface TvTimelineProps {
  position: number
  duration: number
  /** Parts of the episode as shares of it, and the ones that can be skipped. */
  sections: readonly number[]
  skippable: readonly number[]
  /** A position is being chosen: its time shows bigger over the bar. */
  isChoosing: boolean
}

export function TvTimeline({
  position,
  duration,
  sections,
  skippable,
  isChoosing,
}: Readonly<TvTimelineProps>) {
  const share = duration > 0 ? Math.min(position / duration, 1) * 100 : 0
  const time = formatClock(position)
  return (
    <div className="flex items-center gap-4">
      <span className="font-label text-13 w-16 tabular-nums">{time}</span>
      <div
        role="slider"
        tabIndex={0}
        data-tv-control="timeline"
        aria-label={clientText('Position')}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(position)}
        aria-valuetext={time}
        className="group relative h-2 flex-1 bg-neutral-50/25"
      >
        <span aria-hidden="true" className="absolute inset-0 flex">
          {sections.map((width, index) => (
            <span
              key={index}
              style={{ width: `${width * 100}%` }}
              className={
                skippable.includes(index) ? 'bg-brand-400/60' : undefined
              }
            />
          ))}
        </span>
        <span
          aria-hidden="true"
          style={{ width: `${share}%` }}
          className="absolute inset-y-0 left-0 bg-neutral-50"
        />
        <span
          aria-hidden="true"
          style={{ left: `${share}%` }}
          className="bg-neutral-50 absolute top-1/2 size-4 -translate-1/2 rounded-full opacity-0 group-focus:opacity-100"
        />
        {isChoosing ? (
          <output
            style={{ left: `clamp(2.5rem, ${share}%, calc(100% - 2.5rem))` }}
            className="bg-surface font-label text-18 rounded-editorial absolute bottom-6 -translate-x-1/2 px-3 py-1 tabular-nums"
          >
            {time}
          </output>
        ) : null}
      </div>
      <span className="font-label text-13 text-neutral-300 tabular-nums">
        {formatClock(duration)}
      </span>
    </div>
  )
}
