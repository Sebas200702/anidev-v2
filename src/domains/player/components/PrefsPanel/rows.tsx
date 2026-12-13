/**
 * Row building blocks of the preferences panel.
 *
 * @module domains/player/components/PrefsPanel/rows
 */
import { Segmented } from '@player/components/SubtitleStylePanel/fields'
import type { ReactNode } from 'react'

/** Label, optional hint and the control, on one line (stacked on phones). */
export function Row({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-neutral-800 py-3 max-sm:flex-col max-sm:items-stretch">
      <div className="min-w-40 flex-1">
        <p className="text-sm font-semibold text-neutral-50">{label}</p>
        {hint ? <p className="text-xs text-neutral-300">{hint}</p> : null}
      </div>
      <div className="shrink-0 max-sm:w-full">{children}</div>
    </div>
  )
}

/** Small uppercase heading that groups rows. */
export function Group({ title }: { title: string }) {
  return (
    <h3 className="font-label pt-4 text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
      {title}
    </h3>
  )
}

/** On/off switch with an accessible name. */
export function Toggle({
  label,
  isOn,
  onChange,
}: {
  label: string
  isOn: boolean
  onChange: (isOn: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      onClick={() => onChange(!isOn)}
      className="focus-visible:outline-focus aria-checked:bg-brand-700 aria-checked:border-brand-300 relative h-6 w-11 cursor-pointer rounded-full border-2 border-neutral-600 bg-neutral-800 focus-visible:outline-2"
    >
      <span
        className={`absolute top-0.5 size-4 rounded-full bg-neutral-50 transition-[left] ${isOn ? 'left-5' : 'left-0.5'}`}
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
export function Slider(props: SliderProps) {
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
        className="accent-brand-300 focus-visible:outline-focus h-4 w-36 cursor-pointer focus-visible:outline-2 max-sm:flex-1"
      />
      <span className="font-label w-14 text-right text-xs text-neutral-200 tabular-nums">
        {props.value} {props.unit}
      </span>
    </div>
  )
}

export { Segmented }
