/**
 * Helpers of the icon meta list.
 *
 * @module domains/player/components/meta-list/helpers
 */
import { META_ICONS, META_TONE_CLASSES } from './constants'
import type { MetaItem, ResolvedMetaItem } from './types'

/**
 * Resolves the icon component and tone class of each entry.
 *
 * @remarks Entries with a blank label are dropped, so a page can pass optional
 * values (a missing studio, an unknown date) without filtering first.
 * @example
 * resolveMetaItems([{ icon: 'star', label: '9.24', tone: 'accent' }])
 */
export const resolveMetaItems = (
  items: readonly MetaItem[]
): ResolvedMetaItem[] =>
  items
    .filter(({ label }) => label.trim() !== '')
    .map(({ icon, label, tone = 'default' }) => ({
      Icon: META_ICONS[icon],
      label,
      toneClass: META_TONE_CLASSES[tone],
    }))
