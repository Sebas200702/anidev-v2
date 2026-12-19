/**
 * Loads the preview extras of the active quick-search row.
 *
 * @module domains/search/components/quick-search/preview/fetch
 * @remarks
 * Debounced so arrowing through the list fetches only where the focus
 * rests; a newer row aborts the request in flight. Payloads are memoized per
 * `type:id` for the page lifetime. A failure is silent: the panel keeps what
 * the row alone could show.
 */
import {
  QUICK_SEARCH_PREVIEW_DEBOUNCE_MS,
  QUICK_SEARCH_PREVIEW_ENDPOINT,
} from './constants'
import type { QuickSearchPreview } from '@search/utils/preview-facts'
import { isRaw } from '@search/utils/search-rows'
import type { QuickSearchRow } from '@search/utils/search-rows'

const cache = new Map<string, QuickSearchPreview>()
let timer: ReturnType<typeof setTimeout> | undefined
let request: AbortController | null = null

/** Record id of a row (`anime-52991` → `52991`). */
const idOf = (row: QuickSearchRow) => row.id.slice(row.type.length + 1)

const keyOf = (row: QuickSearchRow) => `${row.type}:${idOf(row)}`

/** Payload already loaded for this row, if any. */
export const getCachedPreview = (row: QuickSearchRow) => cache.get(keyOf(row))

/** Drops the pending and in-flight requests (row change, modal close). */
export const cancelPreview = () => {
  clearTimeout(timer)
  request?.abort()
  request = null
}

const load = async (
  row: QuickSearchRow,
  controller: AbortController
): Promise<QuickSearchPreview | undefined> => {
  const params = new URLSearchParams({ type: row.type, id: idOf(row) })
  const response = await fetch(`${QUICK_SEARCH_PREVIEW_ENDPOINT}?${params}`, {
    signal: controller.signal,
  })
  if (!response.ok) return undefined
  const body: unknown = await response.json()
  const data = isRaw(body) ? body.data : undefined
  return isRaw(data) && data.type === row.type
    ? (data as unknown as QuickSearchPreview)
    : undefined
}

/**
 * Fetches the extras of `row` once the focus rests on it.
 *
 * @param row - Active row
 * @param onSettle - Called with the payload, or `undefined` when the request
 * fails; never called when a newer row took over
 */
export const requestPreview = (
  row: QuickSearchRow,
  onSettle: (preview: QuickSearchPreview | undefined) => void
) => {
  cancelPreview()
  timer = setTimeout(async () => {
    const controller = new AbortController()
    request = controller
    const preview = await load(row, controller).catch(() => undefined)
    if (request === controller) request = null
    if (controller.signal.aborted) return
    if (preview) cache.set(keyOf(row), preview)
    onSettle(preview)
  }, QUICK_SEARCH_PREVIEW_DEBOUNCE_MS)
}
