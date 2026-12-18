/**
 * SettingsSlider — a labelled range of the settings aside with its value.
 *
 * @module domains/player/components/SettingsAside/pieces/SettingsSlider
 */
export interface SettingsSliderProps {
  label: string
  hint?: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  onChange: (value: number) => void
  isDisabled?: boolean
  /** Text shown instead of `0`, for example `Off`. */
  zeroLabel?: string
}

export function SettingsSlider(props: Readonly<SettingsSliderProps>) {
  return (
    <label className="flex flex-col gap-1.5 px-2 py-2">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-neutral-50">{props.label}</span>
        <span className="font-label text-brand-300 text-[11px] tracking-[0.12em] tabular-nums">
          {props.value === 0 && props.zeroLabel
            ? props.zeroLabel
            : `${props.value} ${props.unit}`}
        </span>
      </span>
      {props.hint ? (
        <span className="text-[11px] leading-snug text-neutral-400">
          {props.hint}
        </span>
      ) : null}
      <input
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        disabled={props.isDisabled}
        onChange={(event) => props.onChange(Number(event.target.value))}
        className="accent-brand-300 focus-visible:outline-focus w-full cursor-pointer focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50"
      />
    </label>
  )
}
