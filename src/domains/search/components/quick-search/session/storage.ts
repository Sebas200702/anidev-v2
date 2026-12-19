/**
 * Query and tab of the quick-search modal, kept across page navigations.
 *
 * @module domains/search/components/quick-search/session/storage
 * @remarks
 * `ClientRouter` swaps the whole `<dialog>` on every navigation, so the input
 * comes back empty. The last query and tab live in `sessionStorage` (per tab,
 * gone when it closes) and are put back when the modal opens. Storage can be
 * blocked (private mode, policies): every access is guarded and falls back
 * to an empty search.
 */
import {
  QUICK_SEARCH_EMPTY_SESSION,
  QUICK_SEARCH_SESSION_KEY,
  QUICK_SEARCH_TABS,
} from '@search/components/quick-search/constants'
import type { QuickSearchScope } from '@search/utils/search-rows'

export interface SearchSession {
  q: string
  scope: QuickSearchScope
}

type SessionStorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const isScope = (value: unknown): value is QuickSearchScope =>
  QUICK_SEARCH_TABS.some(({ type }) => type === value)

export const readSearchSession = (
  storage: SessionStorageLike
): SearchSession => {
  try {
    const raw = storage.getItem(QUICK_SEARCH_SESSION_KEY)
    if (!raw) return { ...QUICK_SEARCH_EMPTY_SESSION }
    const { q, scope } = JSON.parse(raw) as Record<string, unknown>
    if (typeof q !== 'string' || !isScope(scope))
      return { ...QUICK_SEARCH_EMPTY_SESSION }
    return { q, scope }
  } catch {
    return { ...QUICK_SEARCH_EMPTY_SESSION }
  }
}

export const saveSearchSession = (
  storage: SessionStorageLike,
  session: SearchSession
) => {
  try {
    storage.setItem(QUICK_SEARCH_SESSION_KEY, JSON.stringify(session))
  } catch {
    // keeping the query is a nicety; the modal works without it
  }
}
