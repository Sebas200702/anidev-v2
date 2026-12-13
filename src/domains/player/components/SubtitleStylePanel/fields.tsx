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
}: Readonly<{
  label: string
  children: ReactNode
}>) {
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

/** Three-way radio group drawn as a boxed tab strip. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  text,
  onSelect,
}: Readonly<SegmentedProps<T>>) {
  return (
    <fieldset className="m-0 flex min-w-0 divide-x divide-neutral-600 border border-neutral-600 p-0">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onSelect(option)}
          className="font-label focus-visible:outline-focus aria-pressed:border-brand-300 h-8 flex-1 cursor-pointer border-b-2 border-transparent text-[11px] tracking-[0.14em] text-neutral-400 uppercase focus-visible:outline-2 aria-pressed:text-neutral-50"
        >
          {text[option]}
        </button>
      ))}
    </fieldset>
  )
}

/** Props of {@link SelectBox}. */
export interface SelectBoxProps<T extends string> {
  label: string
  options: readonly T[]
  value: T
  text: Record<T, string>
  onSelect: (value: T) => void
}

/** Boxed native select with the field's current value (font picker). */
export function SelectBox<T extends string>({
  label,
  options,
  value,
  text,
  onSelect,
}: Readonly<SelectBoxProps<T>>) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onSelect(event.target.value as T)}
      className="focus-visible:outline-focus h-9 w-full cursor-pointer rounded-editorial border-2 border-neutral-500 bg-transparent px-3 text-[13px] text-neutral-50 focus-visible:outline-2"
    >
      {options.map((option) => (
        <option key={option} value={option} className="bg-surface-raised">
          {text[option]}
        </option>
      ))}
    </select>
  )
}
