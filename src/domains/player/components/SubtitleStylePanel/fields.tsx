/**
 * Field wrapper and segmented control of the subtitle style panel.
 *
 * @module domains/player/components/SubtitleStylePanel/fields
 */
import { clientText } from '@shared/i18n/translate/client'
import type { ReactNode } from 'react'
import {
  SegmentedGroup,
  type ChoiceFieldProps,
} from '@player/components/shared/segmented-group'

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
      <span className="font-label text-10 tracking-[0.2em] text-neutral-400 uppercase">
        {label}
      </span>
      {children}
    </div>
  )
}

/** Three-way radio group drawn as a boxed tab strip. */
export function Segmented<T extends string>(
  props: Readonly<ChoiceFieldProps<T>>
) {
  return (
    <SegmentedGroup
      {...props}
      groupClassName="m-0 flex min-w-0 divide-x divide-neutral-600 border border-neutral-600 p-0"
      buttonClassName="font-label focus-visible:outline-focus aria-pressed:border-brand-300 h-8 flex-1 cursor-pointer border-b-2 border-transparent text-11 tracking-[0.14em] text-neutral-400 uppercase focus-visible:outline-2 aria-pressed:text-neutral-50"
    />
  )
}

/** Props of {@link SelectBox}. */
export type SelectBoxProps<T extends string> = ChoiceFieldProps<T>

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
      className="focus-visible:outline-focus rounded-editorial text-13 h-9 w-full cursor-pointer border-2 border-neutral-500 bg-transparent px-3 text-neutral-50 focus-visible:outline-2"
    >
      {options.map((option) => (
        <option key={option} value={option} className="bg-surface-raised">
          {clientText(text[option])}
        </option>
      ))}
    </select>
  )
}
