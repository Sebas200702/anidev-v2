/**
 * Trending searches of the quick-search empty state.
 *
 * @module domains/search/components/quick-search/idle/trending
 * @remarks
 * Filled from `GET /api/search/trending` on every open (the endpoint is
 * cached). A chip runs its search inside the modal instead of leaving the
 * page; with nothing trending the block stays hidden.
 */
import { qsText } from '@search/components/quick-search/text'
import { labelOf } from '@shared/i18n/messages'
import {
  QUICK_SEARCH_LABELS,
  QUICK_SEARCH_TRENDING_LIMIT,
} from '@search/components/quick-search/constants'
import {
  make,
  type QuickSearchParts,
} from '@search/components/quick-search/dom'
import { search } from '@search/components/quick-search/request'
import {
  rememberSearch,
  selectScope,
  state,
} from '@search/components/quick-search/session'
import type { QuickSearchType } from '@search/utils/search-rows'

/** One chip: the query to run and the tab to run it in. */
export interface TrendChip {
  query: string
  scope: QuickSearchType
  label: string
}

/** Valid chips from the endpoint payload; unknown catalogs are skipped. */
export const toTrendChips = (data: unknown): TrendChip[] => {
  if (!Array.isArray(data)) return []
  return data.flatMap((entry) => {
    const { type, query } = (entry ?? {}) as { type?: string; query?: string }
    const label = QUICK_SEARCH_LABELS[type as QuickSearchType]
    if (!label || typeof query !== 'string' || !query) return []
    return [{ query, scope: type as QuickSearchType, label }]
  })
}

const renderChip = ({ query, scope, label }: TrendChip) => {
  const item = make('li', '')
  const chip = make(
    'button',
    'border-border-strong bg-surface hover:border-on-surface-muted hover:bg-surface-overlay focus-visible:outline-focus rounded-editorial flex min-h-10 cursor-pointer items-center gap-2.5 border px-3 transition-colors focus-visible:outline-2'
  )
  chip.setAttribute('type', 'button')
  chip.dataset.qsTrend = query
  chip.dataset.qsTrendScope = scope
  chip.append(
    make('span', 'text-on-surface text-sm', query),
    make('span', 'plate-label text-9', labelOf(qsText(), label))
  )
  item.append(chip)
  return item
}

/** Fetches and shows the trending chips; failures leave the block hidden. */
export const loadTrending = async ({
  trending,
  trendingList,
}: QuickSearchParts) => {
  if (!trending || !trendingList) return
  try {
    const response = await fetch(
      `/api/search/trending?limit=${QUICK_SEARCH_TRENDING_LIMIT}`
    )
    if (!response.ok) return
    const { data } = (await response.json()) as { data: unknown }
    const chips = toTrendChips(data)
    trendingList.replaceChildren(...chips.map(renderChip))
    trending.hidden = chips.length === 0
  } catch {
    // trending is a nicety; the empty state still works without it
  }
}

/** Runs a trending chip's search in its tab, without leaving the modal. */
export const runTrend = (parts: QuickSearchParts, chip: HTMLElement) => {
  window.clearTimeout(state.timer)
  selectScope(parts, chip.dataset.qsTrendScope as QuickSearchType)
  parts.input.value = chip.dataset.qsTrend ?? ''
  rememberSearch(parts)
  void search(parts)
  parts.input.focus()
}
