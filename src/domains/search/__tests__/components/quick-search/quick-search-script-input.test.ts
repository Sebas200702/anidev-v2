/**
 * Unit tests for the quick-search controller: typing, Enter and close cleanup.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-script-input
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import {
  mount,
  resetQuickSearchEachTest,
} from './helpers/quick-search-script-env'
import { state } from '@search/components/quick-search/session/state'
import { initQuickSearch } from '@search/components/quick-search/script'

const { win, mocks, factories } = await vi.hoisted(async () =>
  (await import('./helpers/quick-search-script-env')).createQuickSearchKit()
)

vi.mock('@search/components/quick-search/render/audio', factories.audio)
vi.mock('@search/components/quick-search/idle/trending', factories.trending)
vi.mock('@search/components/quick-search/idle/history', factories.history)
vi.mock(
  '@search/components/quick-search/request/search-flow',
  factories.searchFlow
)
vi.mock('astro:transitions/client', factories.transitions)
vi.mock('@components/modal/script', factories.modal)

const type = (input: HTMLInputElement, value: string) => {
  input.value = value
  input.dispatchEvent(new win.Event('input', { bubbles: true }) as never)
}

beforeAll(() => initQuickSearch())

resetQuickSearchEachTest(win, state)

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
    dialog.dispatchEvent(new win.Event('close') as never)
    expect(request.signal.aborted).toBe(true)
    expect((get('[data-qs-loader]') as HTMLElement).dataset.active).toBe(
      'false'
    )
  })

  it('closes a dialog whose parts are gone without failing', () => {
    document.body.innerHTML = '<dialog id="quick-search"></dialog>'
    const dialog = document.querySelector('dialog') as Element
    expect(() =>
      dialog.dispatchEvent(new win.Event('close') as never)
    ).not.toThrow()
  })
})
