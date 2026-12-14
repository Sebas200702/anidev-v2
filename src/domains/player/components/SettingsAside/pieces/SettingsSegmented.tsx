/**
 * SettingsSegmented — 2–4 short options in one row (FIG C).
 *
 * @module domains/player/components/SettingsAside/pieces/SettingsSegmented
 */

export interface SettingsSegmentedProps<T extends string> {
  title?: string
  value: T
  /** `[value, label]` pairs, 2 to 4 of them. */
  options: ReadonlyArray<readonly [T, string]>
  onChange: (value: T) => void
}

export function SettingsSegmented<T extends string>({
  title,
  value,
  options,
  onChange,
}: Readonly<SettingsSegmentedProps<T>>) {
  return (
    <fieldset className="flex flex-col gap-2">
      {title ? (
        <legend className="font-label mb-2 text-[10px] tracking-[0.2em] text-neutral-400 uppercase">
          {title}
        </legend>
      ) : null}
      <div className="flex gap-1.5">
        {options.map(([option, label]) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className="focus-visible:outline-focus font-label h-9 flex-1 cursor-pointer rounded-editorial border border-neutral-600 px-2 text-[11px] tracking-[0.12em] text-neutral-400 uppercase focus-visible:outline-2 aria-pressed:border-brand-300 aria-pressed:text-neutral-50"
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
