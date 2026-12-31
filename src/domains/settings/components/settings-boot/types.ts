import type { AccountSettings } from '@settings/schemas'

export interface SettingsBootProps {
  account?: {
    userId: string
    hasLook: boolean
    settings: AccountSettings | null
  } | null
}
