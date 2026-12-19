/**
 * Types of the icon meta list shared by the player page blocks.
 *
 * @module domains/player/components/meta-list/types
 */
import type { TablerIcon } from '@tabler/icons-react'
import type { META_ICONS } from './constants'

/** Key of one icon in {@link META_ICONS}; plain strings keep the showcase URL-driven. */
export type MetaIconKey = keyof typeof META_ICONS

/** Colour of a meta entry: accent for the headline number, warning for a paused status. */
export type MetaTone = 'default' | 'accent' | 'warning' | 'muted'

/** One icon + label pair as a page describes it. */
export interface MetaItem {
  icon: MetaIconKey
  label: string
  tone?: MetaTone
}

/** A meta entry ready to render. */
export interface ResolvedMetaItem {
  Icon: TablerIcon
  label: string
  toneClass: string
}
