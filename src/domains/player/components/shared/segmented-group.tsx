/**
 * SegmentedGroup — radio-like group of text buttons shared by the player
 * panels; each panel supplies its own look through class names.
 *
 * @module domains/player/components/shared/segmented-group
 */

import { clientText } from '@shared/i18n/translate/client'

/** Choice list shared by every segmented control. */
export interface ChoiceFieldProps<T extends string> {
  label: string
  options: readonly T[]
  value: T
  text: Record<T, string>
  onSelect: (value: T) => void
}

/** Props of {@link SegmentedGroup}. */
export interface SegmentedGroupProps<
  T extends string,
> extends ChoiceFieldProps<T> {
  /** Classes of the surrounding fieldset. */
  groupClassName: string
  /** Classes of every option button. */
  buttonClassName: string
}

/** Radio-like group of text buttons with a screen-reader legend. */
export function SegmentedGroup<T extends string>({
  label,
  options,
  value,
  text,
  onSelect,
  groupClassName,
  buttonClassName,
}: Readonly<SegmentedGroupProps<T>>) {
  return (
    <fieldset className={groupClassName}>
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onSelect(option)}
          className={buttonClassName}
        >
          {clientText(text[option])}
        </button>
      ))}
    </fieldset>
  )
}
