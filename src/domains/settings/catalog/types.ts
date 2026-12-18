/**
 * Shape of the settings catalog.
 *
 * @module domains/settings/catalog/types
 */
import type { IconComponent } from '@components/icon'

/** A value as it is stored; an object stands for part of a larger one. */
export type SettingValue =
  | string
  | number
  | boolean
  | readonly SettingValue[]
  | { readonly [key: string]: SettingValue }

export interface SettingOption {
  value: SettingValue
  label: string
  icon?: IconComponent
  /** Custom property with the colour of a swatch. */
  color?: string
}

export interface RangeControl {
  kind: 'range'
  min: number
  max: number
  step: number
  unit: string
  /** Shown value = stored value × scale. */
  scale?: number
}

export type SettingControl =
  | { kind: 'switch' }
  | {
      kind: 'segments' | 'select' | 'swatches' | 'list'
      options: readonly SettingOption[]
    }
  | { kind: 'order'; options: readonly SettingOption[] }
  | RangeControl

/**
 * What an `order` control stores: every option once, in the order chosen, with
 * whether it shows. The option value is the `key`.
 */
export interface OrderEntry {
  key: string
  on: boolean
  [name: string]: SettingValue
}

/** One preference: a row of a page. */
export interface Setting {
  /** `<group>.<key>…`, see `@settings/utils/settings-store`. */
  path: string
  label: string
  hint?: string
  icon: IconComponent
  control: SettingControl
  /** What applies while nothing is stored. */
  fallback: SettingValue
  /** Disabled while the setting at `path` has the value `off`. */
  needs?: { path: string; off: SettingValue }
}

export type SettingsPreviewKind =
  | 'episode'
  | 'subtitles'
  | 'crossfade'
  | 'lyrics'
  | 'reader'
  | 'mini'
  | 'cards'
  | 'home'
  | 'spoilers'
  | 'hidden'

/** Part of a page that is not a list of preferences. */
export type SettingsPanel =
  | 'profile'
  | 'theme'
  | 'shortcuts'
  | 'security'
  | 'privacy'
  | 'data'

export interface SettingsBlock {
  title?: string
  settings: readonly Setting[]
}

export interface SettingsPage {
  slug: string
  title: string
  description: string
  preview?: SettingsPreviewKind
  panel?: SettingsPanel
  /** Only exists with an account. */
  needsAccount?: boolean
  blocks: readonly SettingsBlock[]
}

export interface SettingsCategory {
  title: string
  icon: IconComponent
  pages: readonly SettingsPage[]
}
