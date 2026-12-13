/**
 * Segmented — bordered choice group of the preferences panel.
 *
 * @module domains/player/components/PrefsPanel/Segmented
 * @remarks
 * Shell FIG. 14-19: 2px strong border, one cell per option separated by a
 * 1px rule, the selected cell filled with the editorial accent.
 */

/** Props of {@link Segmented}. */
export interface SegmentedProps<T extends string> {
  label: string
  options: readonly T[]
  value: T
  text: Record<T, string>
  onSelect: (value: T) => void
}

/** Radio-like group of text buttons. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  text,
  onSelect,
}: Readonly<SegmentedProps<T>>) {
  return (
    <fieldset className="border-border-strong m-0 inline-flex min-w-0 rounded-editorial border-2 p-0 max-sm:flex max-sm:w-full">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onSelect(option)}
          className="font-label focus-visible:outline-focus border-border-strong aria-pressed:bg-editorial-accent cursor-pointer border-r px-2.5 py-1.5 text-[11px] tracking-[0.1em] whitespace-nowrap text-neutral-300 uppercase last:border-r-0 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:text-neutral-50 max-sm:flex-1 max-sm:px-1.5"
        >
          {text[option]}
        </button>
      ))}
    </fieldset>
  )
}
