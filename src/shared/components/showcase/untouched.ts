/**
 * Which fields of the controls form still show the loaded record.
 *
 * @module shared/components/showcase/untouched
 */

/** The parts of a form element the check reads. */
export interface FieldState {
  type?: string
  value?: string
  defaultValue?: string
  checked?: boolean
  defaultChecked?: boolean
  options?: ArrayLike<{ selected: boolean; defaultSelected: boolean }>
}

/**
 * Whether a field was left as the server filled it. Hidden fields always
 * count as touched: they carry the route's own parameters.
 */
export const isUntouched = (field: FieldState): boolean => {
  if (field.type === 'hidden') return false
  if (field.options) {
    return Array.from(field.options).every(
      (option) => option.selected === option.defaultSelected
    )
  }
  if (field.type === 'checkbox') return field.checked === field.defaultChecked
  return field.defaultValue !== undefined && field.value === field.defaultValue
}
