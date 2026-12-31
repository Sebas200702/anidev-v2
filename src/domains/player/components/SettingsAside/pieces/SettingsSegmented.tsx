/**
 * SettingsSegmented — short options side by side, wrapping when they do
 * not fit (FIG C).
 *
 * @module domains/player/components/SettingsAside/pieces/SettingsSegmented
 */

import { clientText } from '@shared/i18n/translate/client'

export interface SettingsSegmentedProps<T extends string | number> {
  title?: string
  value: T
  /** `[value, label]` pairs. */
  options: ReadonlyArray<readonly [T, string]>
  onChange: (value: T) => void
  isDisabled?: boolean
}

export function SettingsSegmented<T extends string | number>({
  title,
  value,
  options,
  onChange,
  isDisabled = false,
}: Readonly<SettingsSegmentedProps<T>>) {
  return (
    <fieldset
      disabled={isDisabled}
      className="flex min-w-0 flex-col gap-1.5 disabled:opacity-50"
    >
      {title ? (
        <legend className="font-label text-10 mb-1.5 tracking-[0.16em] text-neutral-400 uppercase">
          {title}
        </legend>
      ) : null}
      <div className="flex flex-wrap gap-1.5">
        {options.map(([option, label]) => (
          <button
            key={String(option)}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className="focus-visible:outline-focus font-label rounded-editorial text-11 aria-pressed:border-brand-300 aria-pressed:bg-brand-950 aria-pressed:text-brand-300 h-8 min-w-0 flex-auto cursor-pointer truncate border border-neutral-600 px-2 tracking-[0.06em] text-neutral-300 transition-colors hover:border-neutral-300 hover:text-neutral-100 focus-visible:outline-2 disabled:cursor-not-allowed pointer-coarse:h-10"
          >
            {clientText(label)}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
