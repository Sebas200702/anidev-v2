/**
 * SettingsSlider — the 4px range of the settings sheet (mockup FIG. 21).
 *
 * @module domains/player/components/MangaReader/SettingsSlider
 * @remarks
 * A native range restyled: `neutral-700` track, `brand-700` fill drawn with
 * a gradient, 14px `neutral-50` thumb.
 */

/** Props of {@link SettingsSlider}. */
export interface SettingsSliderProps {
  label: string
  min: number
  max: number
  value: number
  onChange: (value: number) => void
}

const THUMB =
  '[&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-neutral-50 [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-neutral-50'
const TRACK =
  '[&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:h-1 [&::-moz-range-track]:bg-transparent [&::-webkit-slider-thumb]:-mt-[5px]'

/** Range input with the sheet's track. */
export function SettingsSlider(props: Readonly<SettingsSliderProps>) {
  const percent = ((props.value - props.min) / (props.max - props.min)) * 100
  return (
    <input
      type="range"
      aria-label={props.label}
      min={props.min}
      max={props.max}
      value={props.value}
      onChange={(event) => props.onChange(Number(event.target.value))}
      style={{
        background: `linear-gradient(to right, var(--color-brand-700) ${percent}%, var(--color-neutral-700) ${percent}%) center / 100% 4px no-repeat`,
      }}
      className={`focus-visible:outline-focus h-4 w-full cursor-pointer appearance-none bg-transparent focus-visible:outline-2 ${TRACK} ${THUMB}`}
    />
  )
}
