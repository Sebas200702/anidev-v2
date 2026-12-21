/**
 * In-memory state and persisted session of the quick-search modal.
 *
 * @module domains/search/components/quick-search/session
 */
export {
  getFullSearchHref,
  startLoading,
  stopLoading,
  showStatus,
  showView,
  state,
  updateFooter,
} from './state'
export { readSearchSession, saveSearchSession } from './storage'
export type { SearchSession } from './storage'
export { rememberSearch, restoreSearch, selectScope } from './view'
