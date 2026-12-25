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

const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)
vi.mock('@components/confirm', () => m)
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

  const clear = async (response: { ok: boolean } | Error) => {
    const fetchMock = vi.fn(async () => {
      if (response instanceof Error) throw response
      return response
    })
    vi.stubGlobal('fetch', fetchMock)
    const { get } = mount()
    get('[data-qs-clear]').insertAdjacentHTML(
      'beforebegin',
      '<div data-qs-history><ul data-qs-history-list><li>x</li></ul></div>'
    )
    click(get('[data-qs-clear]'))
    await new Promise((resolve) => setTimeout(resolve, 0))
    return { get, fetchMock }
  }

  it('asks, then empties the history at once', async () => {
    const { get, fetchMock } = await clear({ ok: true })
    expect(m.confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({
        anchor: get('[data-qs-clear]'),
        title: 'Clear recent searches?',
        tone: 'danger',
      })
    )
    expect(fetchMock).toHaveBeenCalledWith('/api/search-history', {
      method: 'DELETE',
    })
    expect(mocks.invalidateHistory).toHaveBeenCalled()
    expect(get('[data-qs-history-list]').children).toHaveLength(0)
    expect((get('[data-qs-history]') as HTMLElement).hidden).toBe(true)
    expect(m.toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Recent searches cleared' })
    )
  })

  it('keeps the searches when the question is cancelled', async () => {
    m.confirmAction.mockResolvedValueOnce(null)
    const { fetchMock } = await clear({ ok: true })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([{ ok: false }, new Error('offline')])(
    'keeps the list and says so when it fails',
    async (response) => {
      const { get } = await clear(response)
      expect(get('[data-qs-history-list]').children).toHaveLength(1)
      expect(mocks.invalidateHistory).not.toHaveBeenCalled()
      expect(m.toast).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'error',
          title: 'Could not clear your searches',
        })
      )
    }
  )
})
