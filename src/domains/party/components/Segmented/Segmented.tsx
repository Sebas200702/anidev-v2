/**
 * Segmented — radio buttons drawn as one bar.
 *
 * @module domains/party/components/Segmented/Segmented
 * @remarks
 * Inside a page's form it renders as plain radios (`defaultValue`); inside an
 * island `value` and `onChange` drive it.
 */
export interface SegmentedProps<T extends string> {
  /** Name of the radios; unique on the page. */
  name: string
  label: string
  options: readonly { value: T; label: string }[]
  value?: T
  defaultValue?: T
  onChange?: (value: T) => void
  /** As narrow as its words, instead of equal columns. */
  isCompact?: boolean
  className?: string
}

export function Segmented<T extends string>({
  name,
  label,
  options,
  value,
  defaultValue,
  onChange,
  isCompact = false,
  className = '',
}: Readonly<SegmentedProps<T>>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`border-border-strong rounded-editorial grid ${isCompact ? 'auto-cols-max' : 'auto-cols-fr'} grid-flow-col border ${className}`}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="has-checked:bg-brand-700 has-checked:text-on-brand has-focus-visible:outline-focus font-label text-on-surface-muted hover:text-on-surface grid min-h-10 cursor-pointer place-items-center px-2 text-center text-11 leading-tight transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            className="sr-only"
            {...(onChange
              ? {
                  checked: value === option.value,
                  onChange: () => onChange(option.value),
                }
              : { defaultChecked: defaultValue === option.value })}
          />
          {option.label}
        </label>
      ))}
    </div>
  )
}
