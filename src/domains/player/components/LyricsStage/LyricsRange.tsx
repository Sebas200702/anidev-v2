/**
 * LyricsRange — a range slider of the lyrics style panel.
 *
 * @module domains/player/components/LyricsStage/LyricsRange
 */

const RANGE_CLASS =
  'accent-brand-300 focus-visible:outline-focus h-4 w-full cursor-pointer focus-visible:outline-2'

/** Props of {@link LyricsRange}. */
export interface LyricsRangeProps {
  label: string
  /** `min`, `max` and `step` of the input. */
  range: { min: number; max: number; step: number }
  value: number
  onSelect: (value: number) => void
}

/** Range input bound to a numeric style value. */
export function LyricsRange({
  label,
  range,
  value,
  onSelect,
}: Readonly<LyricsRangeProps>) {
  return (
    <input
      type="range"
      aria-label={label}
      {...range}
      value={value}
      onChange={(event) => onSelect(Number(event.target.value))}
      className={RANGE_CLASS}
    />
  )
}
