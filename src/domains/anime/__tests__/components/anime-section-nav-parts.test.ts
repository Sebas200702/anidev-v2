// @vitest-environment happy-dom
/**
 * Unit tests for the tab bar indicator, slide and traversal helpers.
 *
 * @module domains/anime/__tests__/components/anime-section-nav-parts
 */
import { bindTabIndicator } from '@anime/components/anime-section-nav/indicator'
import { slidePanel } from '@anime/components/anime-section-nav/slide'
import { bindTabTraversal } from '@anime/components/anime-section-nav/traversal'
import { afterEach, describe, expect, it, vi } from 'vitest'

const observe = vi.fn()
const disconnect = vi.fn()
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe = observe
    disconnect = disconnect
  }
)

const setReducedMotion = (matches: boolean) =>
  vi.stubGlobal('matchMedia', () => ({ matches }))

const renderNav = () => {
  document.body.innerHTML = `
    <nav data-anime-tabs>
      <ul>
        <a data-anime-tab="overview">O</a>
        <a data-anime-tab="characters" aria-current="page">C</a>
      </ul>
      <span data-anime-tab-indicator></span>
    </nav>
  `
  return document.querySelector('nav') as HTMLElement
}

afterEach(() => vi.clearAllMocks())

describe('bindTabIndicator', () => {
  it('places the bar under the active tab and animates next frame', async () => {
    const nav = renderNav()
    const { update, dispose } = bindTabIndicator(nav)
    const bar = nav.querySelector('[data-anime-tab-indicator]') as HTMLElement
    expect(bar.style.getPropertyValue('--tab-x')).toBe('0px')
    expect(nav.dataset.indicator).toBe('static')
    expect(observe).toHaveBeenCalledTimes(2)
    await new Promise((resolve) => requestAnimationFrame(resolve))
    expect(nav.dataset.indicator).toBe('animated')
    nav.querySelector('[aria-current]')?.removeAttribute('aria-current')
    bar.style.removeProperty('--tab-x')
    update()
    expect(bar.style.getPropertyValue('--tab-x')).toBe('')
    dispose()
    expect(disconnect).toHaveBeenCalled()
  })

  it('is a no-op without a list or bar', () => {
    document.body.innerHTML = '<nav></nav>'
    const nav = document.querySelector('nav') as HTMLElement
    const { update, dispose } = bindTabIndicator(nav)
    update()
    dispose()
    expect(nav.dataset.indicator).toBeUndefined()
  })
})

describe('slidePanel', () => {
  it('slides from the side of the new tab, unless reduced or same', () => {
    const nav = renderNav()
    const panel = document.createElement('div')
    panel.animate = vi.fn() as never
    setReducedMotion(false)
    slidePanel(nav, panel, 'overview', 'characters')
    expect(vi.mocked(panel.animate).mock.calls[0][0]).toContainEqual({
      opacity: 0,
      transform: 'translateX(32px)',
    })
    slidePanel(nav, panel, 'staff', 'staff')
    setReducedMotion(true)
    slidePanel(nav, panel, 'characters', 'overview')
    expect(panel.animate).toHaveBeenCalledTimes(1)
  })
})

describe('bindTabTraversal', () => {
  const defaultLoader = vi.fn()
  const target = { malId: 1, slug: 'bebop' }
  const prepare = (to: string, from = '/anime/1/bebop', type = 'traverse') => {
    const event = Object.assign(new Event('astro:before-preparation'), {
      navigationType: type,
      to: new URL(to, 'http://x'),
      from: new URL(from, 'http://x'),
      loader: defaultLoader,
      newDocument: undefined as Document | undefined,
    })
    document.dispatchEvent(event)
    return event
  }
  const swap = () => {
    const event = Object.assign(new Event('astro:before-swap'), {
      swap: undefined as (() => void) | undefined,
    })
    document.dispatchEvent(event)
    return event
  }

  it('swaps the panel for a traversal between this anime tabs', async () => {
    const fetchPanel = vi.fn(async (href: string) =>
      href.endsWith('/staff') ? '<h2>Staff</h2>' : undefined
    )
    const applyPanel = vi.fn()
    const dispose = bindTabTraversal({ target, fetchPanel, applyPanel })
    expect(swap().swap).toBeUndefined()
    const ok = prepare('/anime/1/bebop/staff')

    await ok.loader()
    expect(defaultLoader).not.toHaveBeenCalled()
    expect(ok.newDocument).toBeDefined()
    swap().swap?.()
    expect(applyPanel).toHaveBeenCalledWith('staff', '<h2>Staff</h2>')
    const missing = prepare('/anime/1/bebop/music')

    await missing.loader()
    expect(defaultLoader).toHaveBeenCalled()
    for (const event of [
      prepare('/anime/1/bebop/staff', '/anime/1/bebop', 'push'),
      prepare('/anime/2/other/staff'),
      prepare('/anime/1/bebop/staff', '/manga/1/x'),
    ])
      expect(vi.isMockFunction(event.loader)).toBe(true)
    dispose()
    expect(vi.isMockFunction(prepare('/anime/1/bebop/staff').loader)).toBe(true)
  })
})

describe('initAnimeTabs', () => {
  it('is a no-op without a tab bar', async () => {
    document.body.innerHTML = ''
    const { initAnimeTabs } = await import(
      '@anime/components/anime-section-nav/script'
    )
    expect(() => initAnimeTabs()()).not.toThrow()
  })
})
