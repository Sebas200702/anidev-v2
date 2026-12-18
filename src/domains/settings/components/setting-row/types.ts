/**
 * @module domains/settings/components/setting-row/types
 */
import type { SettingOption } from '@settings/catalog'

export interface OptionsProps {
  /** Shared by the inputs of the row. */
  name: string
  options: readonly SettingOption[]
  /** Without it, the options that need an account are locked. */
  isSignedIn?: boolean
}
