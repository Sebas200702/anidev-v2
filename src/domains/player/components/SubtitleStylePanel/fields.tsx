/**
 * Field wrapper and segmented control of the subtitle style panel.
 *
 * @module domains/player/components/SubtitleStylePanel/fields
 */
import type { ReactNode } from 'react'

/** Labelled row of the panel. */
export function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
        {label}
      </span>
      {children}
    </div>
  )
}

/** Props of {@link Segmented}. */
export interface SegmentedProps<T extends string> {
  label: string
  options: readonly T[]
  value: T
  text: Record<T, string>
  onSelect: (value: T) => void
}

/** Three-way radio group drawn as tabs. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  text,
  onSelect,
}: SegmentedProps<T>) {
  return (
    <fieldset className="m-0 flex min-w-0 border-0 p-0">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onSelect(option)}
          className="font-label focus-visible:outline-focus aria-pressed:border-brand-300 h-8 flex-1 cursor-pointer border-b-2 border-neutral-700 text-[11px] tracking-[0.14em] text-neutral-400 uppercase focus-visible:outline-2 aria-pressed:text-neutral-50"
        >
          {text[option]}
        </button>
      ))}
    </fieldset>
  )
}
