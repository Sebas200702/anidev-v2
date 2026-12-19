import { afterEach, describe, expect, it, vi } from 'vitest'
import { initHeader } from '@layouts/components/header/script'
import { FakeEventTarget } from '@shared/__tests__/components/helpers/fake-event-target'

class FakeElement extends FakeEventTarget {
  dataset: Record<string, string> = {}
  inert = false
  scrollTop = 0
  scrollHeight = 3000
  clientHeight = 800
  children: Record<string, FakeElement | null> = {}
  querySelector(selector: string) {
    return this.children[selector] ?? null
  }
}

const mount = ({ hasApp = true, hasHeader = true } = {}) => {
  const header = new FakeElement()
  header.dataset.state = 'full'
  const strip = new FakeElement()
  header.children['[data-header-collapsible]'] = strip
  const app = new FakeElement()
  vi.stubGlobal('HTMLElement', FakeElement)
  vi.stubGlobal('document', {
    querySelector: () => (hasHeader ? header : null),
    getElementById: () => (hasApp ? app : null),
  })
  vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
    fn()
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  return { header, strip, app }
}

const scrollTo = (app: FakeElement, top: number) => {
  app.scrollTop = top
  app.emit('scroll')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('initHeader', () => {
  it('returns undefined without a header or a scroll container', () => {
    mount({ hasHeader: false })
    expect(initHeader()).toBeUndefined()
    mount({ hasApp: false })
    expect(initHeader()).toBeUndefined()
  })

  it('condenses on scroll and makes the strip inert', () => {
    const { header, strip, app } = mount()
    initHeader()
    scrollTo(app, 200)
    expect(header.dataset.state).toBe('condensed')
    expect(strip.inert).toBe(true)
  })

  it('expands back near the top and restores the strip', () => {
    const { header, strip, app } = mount()
    initHeader()
    scrollTo(app, 200)
    scrollTo(app, 0)
    expect(header.dataset.state).toBe('full')
    expect(strip.inert).toBe(false)
  })

  it('syncs to the current scroll position on init', () => {
    const { header, app } = mount()
    app.scrollTop = 500
    initHeader()
    expect(header.dataset.state).toBe('condensed')
  })

  it('stops listening after destroy', () => {
    const { header, app } = mount()
    initHeader()?.destroy()
    scrollTo(app, 200)
    expect(header.dataset.state).toBe('full')
  })
})
