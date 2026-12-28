/**
 * Renders the quick-search hits (grouped on the All tab).
 *
 * @module domains/search/components/quick-search/render/rows
 * @remarks
 * Each option is a `<li role=option>` holding the row link; music rows keep
 * their store links and play button beside the link so they never trigger
 * navigation. Section labels are `role=presentation`.
 */
import { applyCardTitles } from '@anime/components/anime-card/titles'
import {
  getOptions,
  make,
  type QuickSearchParts,
} from '@search/components/quick-search/dom'
import { makeThumb } from './parts'
import { renderPreview } from '@search/components/quick-search/preview'
import type {
  QuickSearchGroup,
  QuickSearchRow,
} from '@search/utils/search-rows'
import { getPersonName } from '@search/utils/person-row'

import { makeTrail, makeText } from './row-cells'
const rowsById = new Map<string, QuickSearchRow>()

const makeOption = (row: QuickSearchRow) => {
  rowsById.set(row.id, row)
  const item = make(
    'li',
    'group/row flex items-center gap-2 rounded-editorial pr-2 outline-1 outline-transparent transition-colors hover:bg-surface-overlay aria-selected:bg-brand-950 aria-selected:outline-editorial-accent'
  )
  item.id = `qs-${row.id}`
  item.setAttribute('role', 'option')
  item.setAttribute('aria-selected', 'false')
  const link = make('a', 'flex min-w-0 flex-1 items-center gap-4 px-3 py-2.5')
  link.setAttribute('href', row.href)
  link.setAttribute('tabindex', '-1')
  link.append(
    makeThumb(
      row.thumb,
      row.imageUrl,
      row.type === 'studios' || row.type === 'magazines',
      getPersonName(row)
    ),
    makeText(row)
  )
  item.append(link, makeTrail(row))
  return item
}

const makeLabel = ({ label, total }: QuickSearchGroup) => {
  const item = make('li', 'flex items-center gap-3 px-3 pt-5 pb-2 first:pt-2')
  item.setAttribute('role', 'presentation')
  item.append(
    make('span', 'plate-label', label),
    make('span', 'bg-border h-px flex-1'),
    make(
      'span',
      'plate-label text-10',
      total ? String(total).padStart(2, '0') : ''
    )
  )
  return item
}

/** Replaces the list with the groups' rows (labels only when grouped). */
export const renderGroups = (
  parts: QuickSearchParts,
  groups: QuickSearchGroup[]
) => {
  rowsById.clear()
  parts.results.replaceChildren(
    ...groups.flatMap((group) => [
      ...(group.label ? [makeLabel(group)] : []),
      ...group.rows.map(makeOption),
    ])
  )
  applyCardTitles(parts.results)
  if (!groups.length) renderPreview(parts, undefined)
}

/** Marks one option as active for the combobox and previews it. */
export const setActiveRow = (parts: QuickSearchParts, index: number) => {
  const options = getOptions(parts)
  options.forEach((option, position) => {
    const active = position === index
    option.setAttribute('aria-selected', String(active))
    if (active) option.scrollIntoView({ block: 'nearest' })
  })
  const active = options[index]
  if (active) parts.input.setAttribute('aria-activedescendant', active.id)
  else parts.input.removeAttribute('aria-activedescendant')
  if (active) renderPreview(parts, rowsById.get(active.id.slice(3)))
}
