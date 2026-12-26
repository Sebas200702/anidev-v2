/**
 * @module shared/components/text-field/types
 */
import type { IconComponent } from '@components/icon'

/** Props of `TextField`. Other attributes go to the `<input>`. */
export interface TextFieldProps {
  id: string
  name: string
  label: string
  /** Leading icon; says what the field is for at a glance. */
  icon?: IconComponent
  type?: 'text' | 'email' | 'password' | 'date' | 'search'
  value?: string
  placeholder?: string
  /** Error shown on first paint; scripts change it with `setFieldError`. */
  error?: string
  /** Adds the show/hide button of a password. */
  isRevealable?: boolean
  [attribute: string]: unknown
}
