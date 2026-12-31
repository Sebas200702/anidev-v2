/**
 * Fills the quick-search preview panel for the active row.
 *
 * @module domains/search/components/quick-search/preview/render
 * @remarks
 * The panel paints at once from the row (hero, title, facts) with skeleton
 * lines where the context block goes, then {@link requestPreview} loads the
 * per-catalog extras and the panel repaints with them. If the request fails
 * the row-based panel stays, without the skeleton.
 */
import { localizeFact } from '@search/utils/localize-row'
import { qsWords } from '@search/components/quick-search/text'
import { applyCardTitles } from '@anime/components/anime-card/titles'
import {
  make,
  type QuickSearchParts,
} from '@search/components/quick-search/dom'
import { makeActions } from './actions'
import { makeBlock } from './blocks'
import { QUICK_SEARCH_PREVIEW_MEDIA } from './constants'
import { getPreviewFacts } from '@search/utils/preview-facts'
import { cancelPreview, getCachedPreview, requestPreview } from './fetch'
import { makeHero } from './hero'
import { getPreviewSubtitle } from './subtitle'
import type { PreviewExtra } from './types'
import type { QuickSearchRow } from '@search/utils/search-rows'

let activeId: string | undefined

const makeTitle = (row: QuickSearchRow, extra: PreviewExtra) => {
  const preview = extra === 'loading' ? undefined : extra
  const block = make('div', 'flex shrink-0 flex-col gap-0.75')
  const titleEl = make(
    'p',
    'font-heading text-on-surface m-0 line-clamp-2 text-17 leading-[1.2] tracking-[0.02em] uppercase',
    row.title
  )
  const titleJa =
    row.titleJapanese ??
    (preview && 'titleJapanese' in preview ? preview.titleJapanese : null)
  if (row.titleEnglish) titleEl.dataset.titleEn = row.titleEnglish
  if (titleJa) titleEl.dataset.titleJa = titleJa
  block.append(titleEl)
  const subtitle = getPreviewSubtitle(row, preview)
  if (subtitle)
    block.append(
      make('span', 'text-on-surface-muted truncate text-13', subtitle)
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
  for (const fact of facts) {
    const [label, value] = localizeFact(qsWords(), fact)
    const cell = make('div', 'flex min-w-0 flex-col gap-0.5')
    cell.append(
      make(
        'dt',
        'font-label text-on-surface-subtle text-10 tracking-[0.2em] uppercase',
        label
      ),
      make('dd', 'text-on-surface m-0 truncate text-13 font-bold', value)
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
  applyCardTitles(panel)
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
