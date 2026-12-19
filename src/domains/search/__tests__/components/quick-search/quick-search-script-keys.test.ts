/**
 * Unit tests for the quick-search keyboard controller (open, close, arrows).
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-script-keys
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { initQuickSearch } from '@search/components/quick-search/script'
import { state } from '@search/components/quick-search/session/state'

// happy-dom's environment transforms for the browser, where the
// `astro:transitions/client` virtual module cannot resolve; install its
// globals on the node environment instead.
await vi.hoisted(async () => {
  const { Window } = await import('happy-dom')
  const win = new Window({ url: 'http://localhost/' })
  for (const key of ['document', 'HTMLElement', 'Element', 'KeyboardEvent'])
    vi.stubGlobal(key, win[key as keyof typeof win])
  vi.stubGlobal('window', win)
})

const mocks = vi.hoisted(() => ({
  openModal: vi.fn((dialog: HTMLDialogElement) => {
    dialog.setAttribute('open', '')
  }),
  navigate: vi.fn(),
  search: vi.fn(),
  setActiveRow: vi.fn(),
  searchKey: '/',
}))
vi.mock('@search/components/quick-search/search-key', () => ({
  getSearchKey: () => mocks.searchKey,
}))
vi.mock('@components/modal/script', () => ({ openModal: mocks.openModal }))
vi.mock('astro:transitions/client', () => ({ navigate: mocks.navigate }))
vi.mock('@search/components/quick-search/request/search-flow', () => ({
  search: mocks.search,
}))
vi.mock('@search/components/quick-search/render/rows', () => ({
  setActiveRow: mocks.setActiveRow,
}))
vi.mock('@search/components/quick-search/idle/history', () => ({
  loadHistory: vi.fn(),
}))
vi.mock('@search/components/quick-search/idle/trending', () => ({
  loadTrending: vi.fn(),
  runTrend: vi.fn(),
}))

const mount = (isOpen = true) => {
  document.body.innerHTML = `<dialog id="quick-search" ${isOpen ? 'open' : ''}>
    <input data-qs-input /><div data-qs-empty></div>
    <div data-qs-body><ul data-qs-results>
      <li role="option" id="qs-a"><a href="/anime/a">A</a></li>
      <li role="option" id="qs-b"><a href="/anime/b">B</a></li>
    </ul></div>
    <div data-qs-status><p data-qs-status-title></p>
    <p data-qs-status-text></p><a data-qs-status-link></a></div>
    <a data-qs-all><span data-qs-all-label></span></a></dialog>
    <textarea></textarea>`
  return {
    dialog: document.querySelector('dialog') as HTMLDialogElement,
    input: document.querySelector('input') as HTMLInputElement,
    results: document.querySelector('ul') as HTMLUListElement,
  }
}

const press = (target: EventTarget, key: string, init = {}) => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

beforeAll(() => initQuickSearch())

beforeEach(() => {
  vi.clearAllMocks()
  mocks.searchKey = '/'
  state.active = -1
  state.scope = 'all'
  window.sessionStorage.clear()
})

describe('quick-search keyboard', () => {
  it('ignores keys while the dialog is missing', () => {
    document.body.innerHTML = ''
    expect(press(document.body, 'k', { ctrlKey: true }).defaultPrevented).toBe(
      false
    )
  })

  it('opens on Ctrl+K, Cmd+K and "/" outside text fields', () => {
    const { dialog, input } = mount(false)
    expect(press(document.body, 'k', { metaKey: true }).defaultPrevented).toBe(
      true
    )
    expect(mocks.openModal).toHaveBeenCalledWith(dialog)
    expect(mocks.search).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(input)
    mount(false)
    press(document.body, '/')
    expect(mocks.openModal).toHaveBeenCalledTimes(2)
  })

  it('leaves "/" alone while typing or with a modifier', () => {
    mount(false)
    press(document.querySelector('textarea') as Element, '/')
    press(document.body, '/', { ctrlKey: true })
    press(document.body, 'k')
    expect(mocks.openModal).not.toHaveBeenCalled()
  })

  it('opens on the key chosen for it, not on "/" any more', () => {
    mocks.searchKey = 'q'
    mount(false)
    press(document.body, '/')
    expect(mocks.openModal).not.toHaveBeenCalled()
    press(document.querySelector('textarea') as Element, 'q')
    expect(mocks.openModal).not.toHaveBeenCalled()
    press(document.body, 'q')
    expect(mocks.openModal).toHaveBeenCalledOnce()
  })

  it('ignores keys aimed outside the input of an open dialog', () => {
    mount()
    press(document.body, 'Escape')
    press(document.body, 'k', { ctrlKey: true })
    expect(mocks.openModal).not.toHaveBeenCalled()
  })

  it('closes on Escape without clearing the query', () => {
    const { dialog, input } = mount()
    input.value = 'frieren'
    expect(press(input, 'Escape').defaultPrevented).toBe(true)
    expect(dialog.open).toBe(false)
    expect(input.value).toBe('frieren')
  })

  it('cycles the active row with the arrows', () => {
    const { input } = mount()
    press(input, 'ArrowDown')
    expect(mocks.setActiveRow).toHaveBeenLastCalledWith(expect.anything(), 0)
    press(input, 'ArrowUp')
    press(input, 'ArrowUp')
    expect(state.active).toBe(0)
    press(input, 'Tab')
    expect(mocks.setActiveRow).toHaveBeenCalledTimes(3)
  })

  it('skips arrows when the list is empty or frozen', () => {
    const { input, results } = mount()
    results.inert = true
    expect(press(input, 'ArrowDown').defaultPrevented).toBe(false)
    results.replaceChildren()
    results.inert = false
    press(input, 'ArrowDown')
    expect(mocks.setActiveRow).not.toHaveBeenCalled()
  })
})
