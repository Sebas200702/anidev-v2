// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initScrollTop } from '@components/scroll-top/script'

const mount = (reduced = false) => {
  document.body.innerHTML =
    '<div id="app"></div><button data-scroll-top data-visible="false" inert></button>'
  const app = document.getElementById('app') as HTMLElement
  const button = document.querySelector('[data-scroll-top]') as HTMLElement
  Object.defineProperty(app, 'clientHeight', { value: 800 })
  Object.defineProperty(app, 'scrollHeight', { value: 4000 })
  app.scrollTo = vi.fn() as unknown as typeof app.scrollTo
  vi.stubGlobal('matchMedia', () => ({ matches: reduced }))
  return { app, button }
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
  document.body.innerHTML = ''
})

describe('initScrollTop', () => {
  it('returns undefined when the button or #app is missing', () => {
    document.body.innerHTML = ''
    expect(initScrollTop()).toBeUndefined()
  })

  it('stays hidden and inert within the first viewport', () => {
    const { app, button } = mount()
    const controls = initScrollTop()
    scrollTo(app, 400)
    expect(button.dataset.visible).toBe('false')
    expect(button.inert).toBe(true)
    controls?.destroy()
  })

  it('shows past one viewport and publishes progress as a percentage', () => {
    const { app, button } = mount()
    const controls = initScrollTop()
    scrollTo(app, 1600)
    expect(button.dataset.visible).toBe('true')
    expect(button.inert).toBe(false)
    expect(button.style.getPropertyValue('--scroll-progress')).toBe('50%')
    controls?.destroy()
  })

  it('scrolls #app to the top smoothly on click', () => {
    const { app, button } = mount()
    const controls = initScrollTop()
    button.click()
    expect(app.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
    controls?.destroy()
  })

  it('jumps instantly under prefers-reduced-motion', () => {
    const { app, button } = mount(true)
    const controls = initScrollTop()
    button.click()
    expect(app.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' })
    controls?.destroy()
  })

  it('stops reacting after destroy', () => {
    const { app, button } = mount()
    const controls = initScrollTop()
    controls?.destroy()
    scrollTo(app, 2000)
    button.click()
    expect(button.dataset.visible).toBe('false')
    expect(app.scrollTo).not.toHaveBeenCalled()
  })
})
