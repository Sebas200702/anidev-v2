/**
 * Types of the settings aside: the root sections and their detail views.
 *
 * @module domains/player/components/SettingsAside/types
 */
import type { Icon } from '@tabler/icons-react'
import type { ReactNode } from 'react'

/** A row of the root: opens the view with the same `id`. */
export interface SettingsRowSpec {
  id: string
  icon: Icon
  label: string
  /** What is chosen, shown on the row so the root reads without entering. */
  value: string
  isActive?: boolean
  /** Advanced rows (video server) draw a dashed icon box. */
  isDashed?: boolean
}

export interface SettingsGroupSpec {
  title: string
  rows: SettingsRowSpec[]
}

export interface SettingsViewSpec {
  title: string
  render: () => ReactNode
}

/** Everything one player kind offers in the aside. */
export interface SettingsTree {
  /** Header crumb, for example `Episode · E07`. */
  crumb: string
  groups: SettingsGroupSpec[]
  /** Detail views by id: the root rows' ids plus nested ones. */
  views: Record<string, SettingsViewSpec>
}
