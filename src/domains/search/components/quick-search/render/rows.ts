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
import {
  makeIcon,
  makeMusicTrail,
  makeStatusChip,
  makeTag,
  makeThumb,
} from './parts'
import { renderPreview } from '@search/components/quick-search/preview'
import { ICON_PATHS } from './constants'
import { withStoreMenu } from './store-menu'
import type {
  QuickSearchGroup,
  QuickSearchRow,
} from '@search/utils/search-rows'

const rowsById = new Map<string, QuickSearchRow>()

const makeTrail = (row: QuickSearchRow) => {
  if (row.type === 'music')
    return withStoreMenu(
      makeMusicTrail(row.title, row.streams, row.audioUrl),
      row
    )
  if (!row.score)
    return makeIcon(
      ICON_PATHS.chevron,
      'text-on-surface-subtle size-4.5 shrink-0'
    )
  const trail = make('span', 'flex shrink-0 flex-col items-end gap-0.5')
  const score = make(
    'span',
    'font-label text-on-surface flex items-center gap-1 text-sm'
  )
  score.append(
    makeIcon(ICON_PATHS.star, 'text-editorial-ink size-3.5', 'filled')
  )
  score.append(row.score)
  trail.append(score)
  if (row.note)
    trail.append(
      make('span', 'plate-label text-editorial-ink text-[10px]', row.note)
    )
  return trail
}

const makeText = (row: QuickSearchRow) => {
  const text = make('span', 'flex min-w-0 flex-1 flex-col gap-1')
  const head = make('span', 'flex min-w-0 items-center gap-2')
  if (row.badge) {
    head.append(
      make(
        'span',
        'font-label bg-editorial-accent rounded-editorial shrink-0 px-1.5 py-0.5 text-[10px] font-bold tracking-[0.2em] text-on-brand',
        row.badge
      )
    )
  }
  const titleEl = make(
    'span',
    'font-heading text-on-surface truncate text-base font-bold',
    row.title
  )
  if (row.titleEnglish) titleEl.dataset.titleEn = row.titleEnglish
  if (row.titleJapanese) titleEl.dataset.titleJa = row.titleJapanese
  head.append(titleEl)
  text.append(head)
  if (row.subtitle)
    text.append(
      make('span', 'text-on-surface-muted truncate text-[13px]', row.subtitle)
    )
  const chip = makeStatusChip(row.status)
  if (row.meta || chip || row.tag) {
    const meta = make(
      'span',
      'font-label text-on-surface-muted flex min-w-0 items-center gap-2 text-[11px] tracking-[0.08em] uppercase'
    )
    if (chip) meta.append(chip)
    if (row.tag) meta.append(makeTag(row.tag))
    if (row.meta) meta.append(make('span', 'truncate', row.meta))
    text.append(meta)
  }
  return text
}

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
  link.append(makeThumb(row.thumb, row.imageUrl), makeText(row))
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
      'plate-label text-[10px]',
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
