/**
 * Small form controls of the image settings: field row, segmented choice and
 * switch.
 *
 * @module domains/player/components/EnhanceSettings/controls
 */
import type { ReactNode } from 'react'

/** Footer and inline action button classes. */
export const BUTTON =
  'font-label focus-visible:outline-focus rounded-editorial h-9 cursor-pointer border-2 px-4 text-[11px] tracking-[0.16em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2'

/** Props of {@link Field}. */
export interface FieldProps {
  label: string
  hint?: string
  /** Renders the hint in the warning colour. */
  isWarning?: boolean
  children: ReactNode
}

/** Label, optional hint and the control on the right. */
export function Field({
  label,
  hint,
  isWarning,
  children,
}: Readonly<FieldProps>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-700 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-label text-xs tracking-[0.14em] text-neutral-50 uppercase">
          {label}
        </p>
        {hint ? (
          <p
            className={`text-xs ${isWarning ? 'text-warning' : 'text-neutral-400'}`}
          >
            {hint}
          </p>
        ) : null}
      </div>
      {children}
    </div>
  )
}

/** Props of {@link Segmented}. */
export interface SegmentedProps<T extends string | number> {
  label: string
  value: T
  options: ReadonlyArray<[T, string]>
  isDisabled?: boolean
  onChange: (value: T) => void
}

/** Row of mutually exclusive buttons. */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  isDisabled,
  onChange,
}: Readonly<SegmentedProps<T>>) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
      <legend className="sr-only">{label}</legend>
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          disabled={isDisabled}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className="font-label focus-visible:outline-focus rounded-editorial aria-pressed:text-surface h-8 cursor-pointer border-2 border-neutral-600 px-2.5 text-[11px] tracking-[0.14em] text-neutral-100 uppercase hover:border-neutral-300 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:border-neutral-50 aria-pressed:bg-neutral-50"
        >
          {text}
        </button>
      ))}
    </fieldset>
  )
}

/** Props of {@link Switch}. */
export interface SwitchProps {
  label: string
  isOn: boolean
  isDisabled?: boolean
  onChange: (isOn: boolean) => void
}

/** On/off switch. */
export function Switch({
  label,
  isOn,
  isDisabled,
  onChange,
}: Readonly<SwitchProps>) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={isOn}
      disabled={isDisabled}
      onClick={() => onChange(!isOn)}
      className="focus-visible:outline-focus aria-checked:bg-brand-300 relative h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-neutral-500 bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <span
        aria-hidden="true"
        className={`absolute top-0.5 size-4 rounded-full bg-neutral-50 transition-transform ${isOn ? 'translate-x-5' : 'translate-x-0.5'}`}
      />
    </button>
  )
}
