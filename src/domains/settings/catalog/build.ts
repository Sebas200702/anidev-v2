/**
 * Short forms to write the catalog with.
 *
 * @module domains/settings/catalog/build
 */
import type { IconComponent } from '@components/icon'
import type {
  RangeControl,
  SettingControl,
  SettingOption,
  SettingValue,
} from './types'

export const option = (
  value: SettingValue,
  label: string,
  icon?: IconComponent
): SettingOption => ({ value, label, icon })

export const swatch = (
  value: string,
  label: string,
  color: string
): SettingOption => ({ value, label, color })

export const toggle: SettingControl = { kind: 'switch' }

export const segments = (...options: SettingOption[]): SettingControl => ({
  kind: 'segments',
  options,
})

export const select = (...options: SettingOption[]): SettingControl => ({
  kind: 'select',
  options,
})

export const swatches = (...options: SettingOption[]): SettingControl => ({
  kind: 'swatches',
  options,
})

/** Any number of the options at once; stored as an array. */
export const list = (...options: SettingOption[]): SettingControl => ({
  kind: 'list',
  options,
})

export const range = (
  { min, max }: { min: number; max: number },
  unit: string,
  step: number,
  scale?: number
): RangeControl => ({ kind: 'range', min, max, step, unit, scale })

/** Options the person can move up and down and switch off; stored as an array of `OrderEntry`. */
export const order = (...options: SettingOption[]): SettingControl => ({
  kind: 'order',
  options,
})
