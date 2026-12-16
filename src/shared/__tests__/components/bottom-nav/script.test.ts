// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BOTTOM_NAV_HIDE_DISTANCE } from '@components/bottom-nav/constants'
import { initBottomNav } from '@components/bottom-nav/script'

const mount = () => {
  document.body.innerHTML =
    '<div id="app"></div><nav data-bottom-nav data-hidden="false"></nav>'
  const app = document.getElementById('app') as HTMLElement
  const nav = document.querySelector('[data-bottom-nav]') as HTMLElement
  return { app, nav }
}

const scrollTo = (app: HTMLElement, top: number) => {
  app.scrollTop = top
  app.dispatchEvent(new Event('scroll'))
}

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    fn()
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.documentElement.removeAttribute('data-bottom-nav')
  document.body.innerHTML = ''
})

describe('initBottomNav', () => {
  it('returns undefined when the bar or #app is missing', () => {
    document.body.innerHTML = ''
    expect(initBottomNav()).toBeUndefined()
  })

  it('starts shown and publishes the state on <html>', () => {
    mount()
    const controls = initBottomNav()
    expect(document.documentElement.dataset.bottomNav).toBe('shown')
    controls?.destroy()
  })

  it('hides (and takes the bar out of tab order) when scrolling down', () => {
    const { app, nav } = mount()
    const controls = initBottomNav()
    scrollTo(app, 500)
    scrollTo(app, 500 + BOTTOM_NAV_HIDE_DISTANCE)
    expect(nav.dataset.hidden).toBe('true')
    expect(nav.inert).toBe(true)
    expect(document.documentElement.dataset.bottomNav).toBe('hidden')
    controls?.destroy()
  })

  it('shows again when scrolling back up', () => {
    const { app, nav } = mount()
    const controls = initBottomNav()
    scrollTo(app, 500)
    scrollTo(app, 500 + BOTTOM_NAV_HIDE_DISTANCE)
    scrollTo(app, 300)
    expect(nav.dataset.hidden).toBe('false')
    expect(nav.inert).toBe(false)
    expect(document.documentElement.dataset.bottomNav).toBe('shown')
    controls?.destroy()
  })

  it('stops listening and clears <html> on destroy', () => {
    const { app, nav } = mount()
    const controls = initBottomNav()
    controls?.destroy()
    expect(document.documentElement.dataset.bottomNav).toBeUndefined()
    scrollTo(app, 900)
    scrollTo(app, 900 + BOTTOM_NAV_HIDE_DISTANCE)
    expect(nav.dataset.hidden).toBe('false')
  })
})
