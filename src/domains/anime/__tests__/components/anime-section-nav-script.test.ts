// @vitest-environment happy-dom
/**
 * Unit tests for the lazy detail-page tabs script.
 *
 * @module domains/anime/__tests__/components/anime-section-nav-script
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
  }
)

const [fetchMock, assign, scrollIntoView] = [vi.fn(), vi.fn(), vi.fn()]
const reveal = vi.hoisted(() => vi.fn())
vi.mock('@components/entity-page/tab-scroll', () => ({
  revealActiveTab: reveal,
}))
const instant = { behavior: 'instant' }
let dispose: () => void
let navTop = 0
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const panel = () =>
  document.querySelector('[data-anime-tab-panel]') as HTMLElement
const link = (tab: string) =>
  document.querySelector(`[data-anime-tab="${tab}"]`) as HTMLElement
const click = (element: Element, init: MouseEventInit = {}) => {
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    ...init,
  })
  element.dispatchEvent(event)
  return event
}
const respond = (html: string, ok = true) =>
  fetchMock.mockResolvedValueOnce({ ok, text: async () => html })

beforeEach(async () => {
  vi.resetModules()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.spyOn(window.location, 'assign').mockImplementation(assign)
  HTMLElement.prototype.animate = vi.fn() as never
  HTMLElement.prototype.scrollIntoView = scrollIntoView
  navTop = 0
  sessionStorage.clear()
  history.replaceState(null, '', '/anime/1/bebop')
  document.body.innerHTML = `
    <nav data-anime-tabs data-mal-id="1" data-slug="bebop"><ul data-tab-bar>
      <a data-anime-tab="overview" href="/anime/1/bebop" aria-current="page">O</a>
      <a data-anime-tab="characters" href="/anime/1/bebop/characters">C</a>
      <a data-anime-tab="staff" href="/anime/1/bebop/staff">S</a>
    </ul><span data-anime-tab-indicator></span></nav>
    <section data-anime-tab-panel data-tab="overview"><h2>Overview</h2></section>
    <a id="dl" href="/anime/1/bebop/staff" download>dl</a>
    <a id="blank" href="/anime/1/bebop/staff" target="_blank">new</a>
    <a id="self" href="/anime/1/bebop/staff" target="_self">self</a>
    <a id="far" href="https://elsewhere.test/anime/1/bebop/staff">far</a>
    <a id="other" href="/anime/2/x/staff">other</a>
    <a id="top" href="/anime/1/bebop#app-top">top</a>
  `
  const nav = document.querySelector('nav') as HTMLElement
  nav.getBoundingClientRect = () => ({ top: navTop }) as DOMRect
  const { initAnimeTabs } = await import(
    '@anime/components/anime-section-nav/script'
  )
  dispose = initAnimeTabs()
})

afterEach(() => {
  dispose()
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

describe('initAnimeTabs', () => {
  it('swaps the panel, pushes the URL and announces the swap', async () => {
    const swapped = vi.fn()
    document.addEventListener('anime:tab-swapped', swapped, { once: true })
    respond('<p>Cast</p>')
    const event = click(link('characters'))
    expect(event.defaultPrevented).toBe(true)
    expect(panel().getAttribute('aria-busy')).toBe('true')
    await flush()
    expect(panel().hasAttribute('aria-busy')).toBe(false)
    expect(panel().innerHTML).toBe('<p>Cast</p>')
    expect(window.location.pathname).toBe('/anime/1/bebop/characters')
    expect(link('characters').getAttribute('aria-current')).toBe('page')
    expect(link('overview').hasAttribute('aria-current')).toBe(false)
    expect(document.activeElement).toBe(panel())
    expect(swapped).toHaveBeenCalledTimes(1)
    expect(reveal).toHaveBeenCalledWith(
      document.querySelector('[data-tab-bar]')
    )
    navTop = -10
    click(link('overview'))
    await flush()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(panel().querySelector('h2')?.textContent).toBe('Overview')
    expect(scrollIntoView.mock.lastCall?.[0]).toMatchObject(instant)
  })

  it('returns to where a tab was left when picked from the bar', async () => {
    const app = document.createElement('div')
    app.id = 'app'
    document.body.append(app)
    const { enterScrollEntry } = await import('@utils/scroll-restore')
    enterScrollEntry()
    respond('<p>Cast</p>')
    app.scrollTop = 120
    click(link('characters'))
    await flush()
    app.scrollTop = 700
    click(link('overview'))
    await flush()
    expect(app.scrollTop).toBe(120)
    click(link('characters'))
    await flush()
    expect(app.scrollTop).toBe(700)
  })

  it('only refocuses on the current tab', () => {
    navTop = -5
    click(link('overview'))
    expect(fetchMock).not.toHaveBeenCalled()
    expect(scrollIntoView.mock.lastCall?.[0]).toMatchObject(instant)
  })

  it('falls back to navigation when the partial fails', async () => {
    respond('', false)
    click(link('staff'))
    await flush()
    fetchMock.mockRejectedValueOnce(new Error('offline'))
    click(link('characters'))
    await flush()
    expect(assign).toHaveBeenCalledWith('/anime/1/bebop/staff')
    expect(assign).toHaveBeenLastCalledWith('/anime/1/bebop/characters')
  })

  it('keeps only the latest request and drops all after dispose', async () => {
    respond('<p>Staff</p>')
    respond('<p>Cast</p>')
    click(link('staff'))
    click(link('characters'))
    await flush()
    expect(panel().innerHTML).toBe('<p>Cast</p>')
    respond('<p>Late</p>')
    click(document.getElementById('self') as Element)
    dispose()
    await flush()
    expect(panel().innerHTML).toBe('<p>Cast</p>')
    expect(click(link('overview')).defaultPrevented).toBe(false)
  })

  it('leaves modified, foreign and non-tab clicks to the browser', () => {
    const ignored = [
      click(link('staff'), { ctrlKey: true }),
      click(link('staff'), { button: 1 }),
      click(document.getElementById('dl') as Element),
      click(document.getElementById('blank') as Element),
      click(document.getElementById('far') as Element),
      click(document.getElementById('other') as Element),
      click(document.getElementById('top') as Element),
      click(document.body),
    ]
    for (const event of ignored) expect(event.defaultPrevented).toBe(false)
    const handled = new MouseEvent('click', { bubbles: true, cancelable: true })
    handled.preventDefault()
    link('staff').dispatchEvent(handled)
    document.dispatchEvent(new MouseEvent('click'))
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
