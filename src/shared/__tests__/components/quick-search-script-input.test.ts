/**
 * Unit tests for the quick-search controller: typing, Enter and close cleanup.
 *
 * @module shared/__tests__/components/quick-search-script-input
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { initQuickSearch } from '@components/quick-search/script'
import { state } from '@components/quick-search/session/state'

// happy-dom's environment transforms for the browser, where the
// `astro:transitions/client` virtual module cannot resolve; install its
// globals on the node environment instead.
const win = await vi.hoisted(async () => {
  const { Window } = await import('happy-dom')
  const win = new Window({ url: 'http://localhost/' })
  for (const key of ['document', 'HTMLElement', 'Element', 'KeyboardEvent'])
    vi.stubGlobal(key, win[key as keyof typeof win])
  vi.stubGlobal('window', win)
  return win
})

const mocks = vi.hoisted(() => ({
  openModal: vi.fn((dialog: HTMLDialogElement) => {
    dialog.setAttribute('open', '')
  }),
  navigate: vi.fn(),
  search: vi.fn(),
  loadHistory: vi.fn(),
  runTrend: vi.fn(),
  toggleAudio: vi.fn(),
  stopAudio: vi.fn(),
}))
vi.mock('@components/modal/script', () => ({ openModal: mocks.openModal }))
vi.mock('astro:transitions/client', () => ({ navigate: mocks.navigate }))
vi.mock('@components/quick-search/request/search-flow', () => ({
  search: mocks.search,
}))
vi.mock('@components/quick-search/idle/history', () => ({
  loadHistory: mocks.loadHistory,
}))
vi.mock('@components/quick-search/idle/trending', () => ({
  loadTrending: vi.fn(),
  runTrend: mocks.runTrend,
}))
vi.mock('@components/quick-search/render/audio', () => ({
  toggleAudio: mocks.toggleAudio,
  stopAudio: mocks.stopAudio,
}))

const mount = (isOpen = true) => {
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

const type = (input: HTMLInputElement, value: string) => {
  input.value = value
  input.dispatchEvent(new win.Event('input', { bubbles: true }) as never)
}

beforeAll(() => initQuickSearch())

beforeEach(() => {
  vi.clearAllMocks()
  state.active = -1
  state.scope = 'all'
  win.sessionStorage.clear()
})

describe('quick-search typing, Enter and close', () => {
  it('searches short queries now and debounces longer ones', () => {
    const timer = vi.spyOn(win, 'setTimeout')
    const { input, get } = mount()
    type(input, 'ab')
    expect(mocks.search).toHaveBeenCalledOnce()
    type(input, 'frieren')
    expect(mocks.search).toHaveBeenCalledOnce()
    const debounced = timer.mock.calls.at(-1)?.[0] as () => void
    debounced()
    expect(mocks.search).toHaveBeenCalledTimes(2)
    get('[data-qs-tab]').dispatchEvent(new win.Event('input') as never)
    expect(mocks.search).toHaveBeenCalledTimes(2)
  })

  it('opens the active row, or the full search on Shift+Enter', () => {
    const { input, get } = mount()
    const enter = (shiftKey = false) =>
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', shiftKey, bubbles: true })
      )
    input.value = 'frieren'
    state.active = 0
    enter()
    expect(mocks.navigate).toHaveBeenLastCalledWith('/anime/a')
    enter(true)
    expect(mocks.navigate).toHaveBeenLastCalledWith(
      expect.stringContaining('frieren')
    )
    ;(get('[data-qs-results]') as HTMLElement).inert = true
    input.value = ''
    enter()
    expect(mocks.navigate).toHaveBeenLastCalledWith('/search')
  })

  it('cleans up when the quick-search dialog closes', () => {
    const { dialog, input, get } = mount()
    const request = new AbortController()
    state.request = request
    input.dispatchEvent(new win.Event('close') as never)
    document.dispatchEvent(new win.Event('close') as never)
    expect(mocks.stopAudio).not.toHaveBeenCalled()
    dialog.dispatchEvent(new win.Event('close') as never)
    expect(request.signal.aborted).toBe(true)
    expect(mocks.stopAudio).toHaveBeenCalledOnce()
    expect((get('[data-qs-loader]') as HTMLElement).dataset.active).toBe(
      'false'
    )
  })

  it('closes a dialog whose parts are gone without failing', () => {
    document.body.innerHTML = '<dialog id="quick-search"></dialog>'
    const dialog = document.querySelector('dialog') as Element
    dialog.dispatchEvent(new win.Event('close') as never)
    expect(mocks.stopAudio).toHaveBeenCalledOnce()
  })
})
