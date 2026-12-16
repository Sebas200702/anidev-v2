/**
 * Unit tests for the quick-search controller clicks: open, play, tabs, trends, clear.
 *
 * @module shared/__tests__/components/quick-search-script-clicks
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
  syncAudioButtons: vi.fn(),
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
  syncAudioButtons: mocks.syncAudioButtons,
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

const click = (target: Element) =>
  target.dispatchEvent(new win.MouseEvent('click', { bubbles: true }) as never)

beforeAll(() => initQuickSearch())

beforeEach(() => {
  vi.clearAllMocks()
  state.active = -1
  state.scope = 'all'
  win.sessionStorage.clear()
})

describe('quick-search clicks', () => {
  it('opens from any trigger, once', () => {
    const { get } = mount(false)
    click(get('[data-quick-search-open] i'))
    click(get('[data-quick-search-open]'))
    expect(mocks.openModal).toHaveBeenCalledOnce()
  })

  it('ignores clicks while the dialog is closed or missing', () => {
    const { get } = mount(false)
    click(get('[data-qs-play]'))
    document.body.innerHTML = '<p></p>'
    click(get('p'))
    expect(mocks.toggleAudio).not.toHaveBeenCalled()
  })

  it('routes play, tab and trend buttons', () => {
    const { get } = mount()
    click(get('[data-qs-play]'))
    expect(mocks.toggleAudio).toHaveBeenCalledWith(get('[data-qs-play]'), false)
    click(get('[data-qs-tab] b'))
    expect(state.scope).toBe('manga')
    expect(mocks.search).toHaveBeenCalledOnce()
    click(get('[data-qs-trend]'))
    expect(mocks.runTrend).toHaveBeenCalledOnce()
  })

  it('clears the history, then reloads it', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    const { get } = mount()
    click(get('[data-qs-clear]'))
    expect(fetchMock).toHaveBeenCalledWith('/api/search-history', {
      method: 'DELETE',
    })
    await vi.waitFor(() => expect(mocks.loadHistory).toHaveBeenCalled())
  })
})
