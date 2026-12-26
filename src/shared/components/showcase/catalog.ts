/**
 * What the catalog shows: the groups, their cards and which of them wait for a
 * search.
 *
 * @module shared/components/showcase/catalog
 */
import { groupEntries, ownerOf } from './group-entries'
import { SHOWCASE_PREVIEWS } from './previews'
import type { ShowcaseEntry } from './types'

const order = Object.keys(SHOWCASE_PREVIEWS)
const rank = (slug: string) => {
  const index = order.indexOf(slug)
  return index === -1 ? order.length : index
}

/**
 * @param owner - The `?owner=` filter; unknown values are ignored
 * @returns Without a filter, each group's drawn cards first and the rest marked
 * `extra` (a group with nothing drawn shows all of them); with one, every card
 * of that owner
 */
export const catalogGroups = (
  entries: readonly ShowcaseEntry[],
  owner: string | undefined
) => {
  const all = groupEntries(entries)
  const chosen = all.filter((group) => group.id === owner)
  const narrowed = chosen.length > 0
  return (narrowed ? chosen : all).map((group) => {
    const items = [...group.items].sort((a, b) => rank(a.slug) - rank(b.slug))
    const drawn = items.some((entry) => entry.slug in SHOWCASE_PREVIEWS)
    const cards = items.map((entry) => ({
      entry,
      extra: !narrowed && drawn && !(entry.slug in SHOWCASE_PREVIEWS),
    }))
    const { kanji, emblem } = ownerOf(group.id)
    return {
      id: group.id,
      label: group.label,
      kanji,
      emblem,
      total: items.length,
      cards,
      hasMore: cards.some((card) => card.extra),
    }
  })
}
