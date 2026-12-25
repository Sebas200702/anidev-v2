/**
 * Test helper: environment, mocks and markup shared by the quick-search controller tests.
 *
 * @module domains/search/__tests__/components/quick-search/helpers/quick-search-script-env
 * @remarks
 * Build `win`, `mocks` and `factories` together inside `vi.hoisted`
 * (`createQuickSearchKit`) so the `vi.mock` factories can reach them before the controller loads.
 * This module must not import the controller itself.
 */
import { beforeEach, vi } from 'vitest'

/**
 * Installs happy-dom's globals on the node environment: its environment transforms target the
 * browser, where the `astro:transitions/client` virtual module cannot resolve.
 */
const installHappyWindow = async () => {
  const { Window } = await import('happy-dom')
  const win = new Window({ url: 'http://localhost/' })
  for (const key of ['document', 'HTMLElement', 'Element', 'KeyboardEvent'])
    vi.stubGlobal(key, win[key as keyof typeof win])
  vi.stubGlobal('window', win)
  return win
}

const createQuickSearchMocks = () => ({
  openModal: vi.fn((dialog: HTMLDialogElement) => {
    dialog.setAttribute('open', '')
  }),
  navigate: vi.fn(),
  search: vi.fn(),
  loadHistory: vi.fn(),
  invalidateHistory: vi.fn(),
  runTrend: vi.fn(),
  toggleAudio: vi.fn(),
  syncAudioButtons: vi.fn(),
})

type QuickSearchMocks = ReturnType<typeof createQuickSearchMocks>

const quickSearchFactories = (mocks: QuickSearchMocks) => ({
  modal: () => ({ openModal: mocks.openModal }),
  transitions: () => ({ navigate: mocks.navigate }),
  searchFlow: () => ({ search: mocks.search }),
  history: () => ({
    loadHistory: mocks.loadHistory,
    invalidateHistoryCache: mocks.invalidateHistory,
  }),
  trending: () => ({ loadTrending: vi.fn(), runTrend: mocks.runTrend }),
  audio: () => ({
    toggleAudio: mocks.toggleAudio,
    syncAudioButtons: mocks.syncAudioButtons,
  }),
})

/** Everything a quick-search controller test builds inside `vi.hoisted`. */
export const createQuickSearchKit = async () => {
  const win = await installHappyWindow()
  const mocks = createQuickSearchMocks()
  return { win, mocks, factories: quickSearchFactories(mocks) }
}

/** Renders the quick-search dialog (open by default) and returns lookups into it. */
export const mount = (isOpen = true) => {
  document.body.innerHTML = `<button data-quick-search-open><i></i></button>
    <dialog id="quick-search" ${isOpen ? 'open' : ''}>
    <button data-qs-tab="manga"><b></b></button>
    <button data-qs-play="/a.mp3"></button><button data-qs-trend="x"></button>
    <button data-qs-clear></button><div data-qs-loader></div>
    <input data-qs-input /><div data-qs-empty></div>
    <div data-qs-body><ul data-qs-results>
      <li role="option" id="qs-a"><a href="/anime/a">A</a></li></ul></div>
    <div data-qs-status><p data-qs-status-title></p>
    <p data-qs-status-text></p><a data-qs-status-link></a></div>
    <a data-qs-all><span data-qs-all-label></span></a></dialog>`
  return {
    dialog: document.querySelector('dialog') as HTMLDialogElement,
    input: document.querySelector('input') as HTMLInputElement,
    get: (selector: string) => document.querySelector(selector) as Element,
  }
}

/** Registers the per-test reset of the controller state, mocks and session storage. */
export const resetQuickSearchEachTest = (
  win: { sessionStorage: { clear: () => void } },
  state: { active: number; scope: string }
) => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.active = -1
    state.scope = 'all'
    win.sessionStorage.clear()
  })
}
