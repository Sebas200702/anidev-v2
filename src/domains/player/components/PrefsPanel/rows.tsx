/**
 * Row building blocks of the preferences panel.
 *
 * @module domains/player/components/PrefsPanel/rows
 */
import type { ReactNode } from 'react'

/** Label, optional hint and the control, on one line (stacked on phones). */
export function Row({
  label,
  hint,
  children,
}: Readonly<{
  label: string
  hint?: string
  children: ReactNode
}>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border py-3 max-sm:flex-col max-sm:items-stretch">
      <div className="min-w-40 flex-1">
        <p className="text-sm font-semibold text-neutral-50">{label}</p>
        {hint ? <p className="text-xs text-neutral-400">{hint}</p> : null}
      </div>
      <div className="shrink-0 max-sm:w-full">{children}</div>
    </div>
  )
}

/** Small uppercase heading that groups rows. */
export function Group({ title }: Readonly<{ title: string }>) {
  return (
    <h3 className="font-label text-editorial-ink pt-4 text-[11px] tracking-[0.2em] uppercase">
      {title}
    </h3>
  )
}

/** On/off switch with an accessible name. */
export function Toggle({
  label,
  isOn,
  onChange,
}: Readonly<{
  label: string
  isOn: boolean
  onChange: (isOn: boolean) => void
}>) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      onClick={() => onChange(!isOn)}
      className="focus-visible:outline-focus bg-surface border-border-strong aria-checked:bg-editorial-accent aria-checked:border-brand-400 relative h-5 w-9 cursor-pointer rounded-editorial border-2 focus-visible:outline-2"
    >
      <span
        className={`absolute top-0.5 size-3 rounded-[1px] transition-[left] ${isOn ? 'left-[18px] bg-neutral-50' : 'left-0.5 bg-neutral-400'}`}
      />
    </button>
  )
}

/** Props of {@link Slider}. */
export interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  onChange: (value: number) => void
}

/** Slider with its current value written beside it. */
export function Slider(props: Readonly<SliderProps>) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        aria-label={props.label}
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(event) => props.onChange(Number(event.target.value))}
        style={
          {
            '--fill': `${((props.value - props.min) / (props.max - props.min)) * 100}%`,
          } as never
        }
        className="focus-visible:outline-focus h-1 w-36 cursor-pointer appearance-none rounded-none bg-[linear-gradient(to_right,var(--color-brand-700)_var(--fill),var(--color-neutral-700)_var(--fill))] focus-visible:outline-2 focus-visible:outline-offset-4 max-sm:flex-1 [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-neutral-50 [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-neutral-50"
      />
      <span className="font-label w-14 text-right text-[11px] text-neutral-400 tabular-nums">
        {props.value} {props.unit}
      </span>
    </div>
  )
}

export { Segmented } from './Segmented'
