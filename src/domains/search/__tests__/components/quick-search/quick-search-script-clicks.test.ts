/**
 * Unit tests for the quick-search controller clicks: open, play, tabs, trends, clear.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-script-clicks
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { initQuickSearch } from '@search/components/quick-search/script'
import { state } from '@search/components/quick-search/session/state'
import {
  mount,
  resetQuickSearchEachTest,
} from './helpers/quick-search-script-env'

const { win, mocks, factories } = await vi.hoisted(async () =>
  (await import('./helpers/quick-search-script-env')).createQuickSearchKit()
)

vi.mock('@components/modal/script', factories.modal)
vi.mock('astro:transitions/client', factories.transitions)
vi.mock(
  '@search/components/quick-search/request/search-flow',
  factories.searchFlow
)
vi.mock('@search/components/quick-search/idle/history', factories.history)
vi.mock('@search/components/quick-search/idle/trending', factories.trending)
vi.mock('@search/components/quick-search/render/audio', factories.audio)

const click = (target: Element) =>
  target.dispatchEvent(new win.MouseEvent('click', { bubbles: true }) as never)

beforeAll(() => initQuickSearch())

resetQuickSearchEachTest(win, state)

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
