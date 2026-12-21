// @vitest-environment happy-dom
/**
 * Unit tests for the lazy quick-search bootstrapper.
 *
 * @module domains/search/components/quick-search/__tests__/boot
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  bootQuickSearch,
  type QuickSearchController,
} from '@search/components/quick-search/boot'

const mount = (isOpen = false) => {
  document.body.innerHTML = `<button data-quick-search-open><span>Open</span></button>
    <dialog id="quick-search" ${isOpen ? 'open' : ''}></dialog>
    <textarea></textarea>`
}

const press = (
  target: EventTarget,
  key: string,
  init: KeyboardEventInit = {}
) => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

describe('bootQuickSearch', () => {
  let cleanup: (() => void) | null = null

  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    })
    mount(false)
  })

  afterEach(() => {
    cleanup?.()
    cleanup = null
    vi.unstubAllGlobals()
  })

  it('loads, initializes and opens on [data-quick-search-open] click once', async () => {
    const controller: QuickSearchController = {
      initQuickSearch: vi.fn(),
      openQuickSearch: vi.fn(),
    }
    const load = vi.fn(async () => controller)
    cleanup = bootQuickSearch(load)

    const nested = document.querySelector(
      '[data-quick-search-open] span'
    ) as Element
    nested.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    nested.dispatchEvent(new MouseEvent('click', { bubbles: true }))

    await vi.waitFor(() => {
      expect(controller.initQuickSearch).toHaveBeenCalledOnce()
      expect(controller.openQuickSearch).toHaveBeenCalledOnce()
    })
    expect(load).toHaveBeenCalledOnce()
  })

  it('loads and opens on Cmd+K and Ctrl+K', async () => {
    const controller: QuickSearchController = {
      initQuickSearch: vi.fn(),
      openQuickSearch: vi.fn(),
    }
    const load = vi.fn(async () => controller)
    cleanup = bootQuickSearch(load)

    const event = press(document.body, 'k', { metaKey: true })
    expect(event.defaultPrevented).toBe(true)

    await vi.waitFor(() => {
      expect(controller.initQuickSearch).toHaveBeenCalledOnce()
      expect(controller.openQuickSearch).toHaveBeenCalledOnce()
    })
  })

  it('loads on "/" outside inputs and ignores it while typing or modified', async () => {
    const controller: QuickSearchController = {
      initQuickSearch: vi.fn(),
      openQuickSearch: vi.fn(),
    }
    const load = vi.fn(async () => controller)
    cleanup = bootQuickSearch(load)

    press(document.querySelector('textarea') as Element, '/')
    press(document.body, '/', { ctrlKey: true })
    expect(load).not.toHaveBeenCalled()

    const event = press(document.body, '/')
    expect(event.defaultPrevented).toBe(true)

    await vi.waitFor(() => {
      expect(controller.openQuickSearch).toHaveBeenCalledOnce()
    })
  })

  it('skips the open when Escape arrives before the lazy script loads', async () => {
    const controller: QuickSearchController = {
      initQuickSearch: vi.fn(),
      openQuickSearch: vi.fn(),
    }
    let resolve: (value: QuickSearchController) => void = () => {}
    const load = vi.fn(
      () => new Promise<QuickSearchController>((done) => (resolve = done))
    )
    cleanup = bootQuickSearch(load)

    press(document.body, '/')
    press(document.body, 'Escape')
    resolve(controller)

    await vi.waitFor(() =>
      expect(controller.initQuickSearch).toHaveBeenCalledOnce()
    )
    expect(controller.openQuickSearch).not.toHaveBeenCalled()
  })

  it('honors a custom search key stored in localStorage prefs', async () => {
    localStorage.setItem(
      'anidev:player:prefs',
      JSON.stringify({ controls: { keys: { search: 'q' } } })
    )
    const controller: QuickSearchController = {
      initQuickSearch: vi.fn(),
      openQuickSearch: vi.fn(),
    }
    const load = vi.fn(async () => controller)
    cleanup = bootQuickSearch(load)

    press(document.body, '/')
    expect(load).not.toHaveBeenCalled()

    const event = press(document.body, 'q')
    expect(event.defaultPrevented).toBe(true)

    await vi.waitFor(() => {
      expect(controller.openQuickSearch).toHaveBeenCalledOnce()
    })
  })

  it('ignores keyboard triggers when the dialog is missing or already open', () => {
    const load = vi.fn()
    cleanup = bootQuickSearch(load)

    mount(true)
    expect(press(document.body, 'k', { ctrlKey: true }).defaultPrevented).toBe(
      false
    )

    document.body.innerHTML = ''
    expect(press(document.body, 'k', { ctrlKey: true }).defaultPrevented).toBe(
      false
    )
    expect(load).not.toHaveBeenCalled()
  })

  it('re-attaches listeners if dynamic import fails so the user can retry', async () => {
    const controller: QuickSearchController = {
      initQuickSearch: vi.fn(),
      openQuickSearch: vi.fn(),
    }
    const load = vi
      .fn<() => Promise<QuickSearchController>>()
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(controller)
    cleanup = bootQuickSearch(load)

    const trigger = document.querySelector(
      '[data-quick-search-open]'
    ) as Element
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }))

    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1))
    // Flush microtask queue so the catch handler re-attaches listeners
    await Promise.resolve()

    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledTimes(2)
      expect(controller.openQuickSearch).toHaveBeenCalledOnce()
    })
  })
})
