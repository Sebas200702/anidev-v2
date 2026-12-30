/**
 * "Clear" of the recent searches: asked first, emptied at once.
 *
 * @module domains/search/components/quick-search/idle/clear-history
 */
import { qsText } from '@search/components/quick-search/text'
import { confirmAction } from '@components/confirm'
import { toast } from '@components/toaster'
import type { QuickSearchParts } from '@search/components/quick-search/dom'
import { invalidateHistoryCache } from './history'

const ID = 'clear-searches'

const remove = async (): Promise<boolean> => {
  try {
    return (await fetch('/api/search-history', { method: 'DELETE' })).ok
  } catch {
    return false
  }
}

export const clearHistory = async (
  { history, historyList }: QuickSearchParts,
  anchor: HTMLElement
) => {
  const t = qsText()
  const answer = await confirmAction({
    anchor,
    title: t.clearTitle,
    body: t.clearBody,
    confirmLabel: t.clear,
    tone: 'danger',
  })
  if (!answer) return
  if (!(await remove())) {
    toast({ id: ID, kind: 'error', title: t.clearFailed })
    return
  }
  invalidateHistoryCache()
  historyList?.replaceChildren()
  if (history) history.hidden = true
  toast({ id: ID, kind: 'success', title: t.cleared })
}
