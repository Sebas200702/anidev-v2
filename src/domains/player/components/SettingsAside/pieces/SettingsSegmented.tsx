/**
 * SettingsSegmented — 2–4 short options in one row (FIG C).
 *
 * @module domains/player/components/SettingsAside/pieces/SettingsSegmented
 */

export interface SettingsSegmentedProps<T extends string | number> {
  title?: string
  value: T
  /** `[value, label]` pairs, 2 to 4 of them. */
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
      className="flex flex-col gap-1.5 disabled:opacity-50"
    >
      {title ? (
        <legend className="font-label mb-1.5 text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
          {title}
        </legend>
      ) : null}
      <div className="flex gap-1.5">
        {options.map(([option, label]) => (
          <button
            key={String(option)}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className="focus-visible:outline-focus font-label h-8 min-w-0 flex-1 cursor-pointer truncate rounded-editorial border border-neutral-600 px-2 text-[11px] tracking-[0.06em] text-neutral-300 transition-colors hover:border-neutral-300 hover:text-neutral-100 focus-visible:outline-2 pointer-coarse:h-10 disabled:cursor-not-allowed aria-pressed:border-brand-300 aria-pressed:bg-brand-950 aria-pressed:text-brand-300"
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
