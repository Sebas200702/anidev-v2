/**
 * Fills the quick-search preview panel for the active row.
 *
 * @module shared/components/quick-search/render-preview
 * @remarks
 * The panel paints at once from the row (hero, title, facts) with skeleton
 * lines where the context block goes, then {@link requestPreview} loads the
 * per-catalog extras and the panel repaints with them. If the request fails
 * the row-based panel stays, without the skeleton.
 */
import { make } from './dom'
import type { QuickSearchParts } from './dom'
import { makeActions } from './preview-actions'
import { makeBlock } from './preview-blocks'
import { QUICK_SEARCH_PREVIEW_MEDIA } from './preview-constants'
import { getPreviewFacts } from './preview-facts'
import {
  cancelPreview,
  getCachedPreview,
  requestPreview,
} from './preview-fetch'
import { makeHero } from './preview-hero'
import { getPreviewSubtitle } from './preview-subtitle'
import type { PreviewExtra } from './preview-types'
import type { QuickSearchRow } from './types'

let activeId: string | undefined

const makeTitle = (row: QuickSearchRow, extra: PreviewExtra) => {
  const preview = extra === 'loading' ? undefined : extra
  const block = make('div', 'flex shrink-0 flex-col gap-0.75')
  block.append(
    make(
      'p',
      'font-heading text-on-surface m-0 line-clamp-2 text-[17px] leading-[1.2] tracking-[0.02em] uppercase',
      row.title
    )
  )
  const subtitle = getPreviewSubtitle(row, preview)
  if (subtitle)
    block.append(
      make('span', 'text-on-surface-muted truncate text-[13px]', subtitle)
    )
  return block
}

const makeFacts = (row: QuickSearchRow, extra: PreviewExtra) => {
  const facts = getPreviewFacts(row, extra === 'loading' ? undefined : extra)
  if (!facts.length) return []
  const list = make(
    'dl',
    'border-border m-0 grid shrink-0 grid-cols-2 gap-x-4 gap-y-2.25 border-t pt-2.5'
  )
  for (const [label, value] of facts) {
    const cell = make('div', 'flex min-w-0 flex-col gap-0.5')
    cell.append(
      make(
        'dt',
        'font-label text-on-surface-subtle text-[10px] tracking-[0.2em] uppercase',
        label
      ),
      make('dd', 'text-on-surface m-0 truncate text-[13px] font-bold', value)
    )
    list.append(cell)
  }
  return [list]
}

const paint = (
  panel: HTMLElement,
  row: QuickSearchRow,
  extra: PreviewExtra
) => {
  const preview = extra === 'loading' ? undefined : extra
  panel
    .querySelector('[data-qsp-body]')
    ?.replaceChildren(
      makeHero(row, preview),
      makeTitle(row, extra),
      ...makeFacts(row, extra),
      ...makeBlock(row.type, extra)
    )
  panel
    .querySelector('[data-qsp-actions]')
    ?.replaceChildren(...makeActions(row, preview))
  panel.dataset.type = row.type
}

/** Shows `row` in the panel (or hides the panel when there is none). */
export const renderPreview = (
  parts: QuickSearchParts,
  row: QuickSearchRow | undefined
) => {
  const panel = parts.preview
  if (!panel) return
  if (!row) {
    cancelPreview()
    activeId = undefined
    panel.hidden = true
    delete panel.dataset.ready
    return
  }
  activeId = row.id
  const cached = getCachedPreview(row)
  paint(panel, row, cached ?? 'loading')
  panel.hidden = false
  panel.dataset.ready = ''
  if (cached || !matchMedia(QUICK_SEARCH_PREVIEW_MEDIA).matches)
    return cancelPreview()
  requestPreview(row, (preview) => {
    if (activeId === row.id) paint(panel, row, preview)
  })
}
