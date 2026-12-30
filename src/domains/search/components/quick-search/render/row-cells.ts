/**
 * Trailing and text cells of a quick-search row.
 *
 * @module domains/search/components/quick-search/render/row-cells
 */
import {
  localizeNote,
  localizeRowMeta,
  localizeTag,
} from '@search/utils/localize-row'
import { qsWords } from '@search/components/quick-search/text'
import { make } from '@search/components/quick-search/dom'
import { makeIcon, makeMusicTrail, makeStatusChip, makeTag } from './parts'
import { ICON_PATHS } from './constants'
import { withStoreMenu } from './store-menu'
import type { QuickSearchRow } from '@search/utils/search-rows'

export const makeTrail = (row: QuickSearchRow) => {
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
  score.append(qsWords().number(row.score))
  trail.append(score)
  if (row.note)
    trail.append(
      make(
        'span',
        'plate-label text-editorial-ink text-10',
        localizeNote(qsWords(), row.note)
      )
    )
  return trail
}

export const makeText = (row: QuickSearchRow) => {
  const text = make('span', 'flex min-w-0 flex-1 flex-col gap-1')
  const head = make('span', 'flex min-w-0 items-center gap-2')
  if (row.badge) {
    head.append(
      make(
        'span',
        'font-label bg-editorial-accent rounded-editorial shrink-0 px-1.5 py-0.5 text-10 font-bold tracking-[0.2em] text-on-brand',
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
      make('span', 'text-on-surface-muted truncate text-13', row.subtitle)
    )
  const chip = makeStatusChip(row.status)
  if (row.meta || chip || row.tag) {
    const meta = make(
      'span',
      'font-label text-on-surface-muted flex min-w-0 items-center gap-2 text-11 tracking-[0.08em] uppercase'
    )
    if (chip) meta.append(chip)
    if (row.tag) meta.append(makeTag(localizeTag(qsWords(), row.tag)))
    if (row.meta)
      meta.append(
        make('span', 'truncate', localizeRowMeta(qsWords(), row.meta, row.type))
      )
    text.append(meta)
  }
  return text
}
