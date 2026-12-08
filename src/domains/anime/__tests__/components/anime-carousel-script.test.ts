import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initCarousel } from '@anime/components/anime-carousel/script'
import {
  AUTOPLAY_INTERVAL_MS,
  AUTOPLAY_RESET_MS,
  DOT_ACTIVE_CLASS,
  DOT_INACTIVE_CLASS,
} from '@anime/components/anime-carousel/consts'

type Listener = () => void

const makeEl = () => {
  const listeners = new Map<string, Set<Listener>>()
  const attrs = new Map<string, string>()
  return {
    style: {} as Record<string, string>,
    className: '',
    attrs,
    listeners,
    setAttribute: (name: string, value: string) => attrs.set(name, value),
    toggleAttribute: (name: string, force: boolean) => {
      if (force) attrs.set(name, '')
      else attrs.delete(name)
    },
    addEventListener: (type: string, fn: Listener) => {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type)?.add(fn)
    },
    removeEventListener: (type: string, fn: Listener) => {
      listeners.get(type)?.delete(fn)
    },
    click: () => {
      for (const fn of listeners.get('click') ?? []) fn()
    },
    count: () => listeners.get('click')?.size ?? 0,
  }
}

type El = ReturnType<typeof makeEl>

const mount = (
  options: { total?: number; reduced?: boolean; buttons?: boolean } = {}
) => {
  const { total = 3, reduced = false, buttons = true } = options
  const slides = Array.from({ length: total }, makeEl)
  const dots = Array.from({ length: total }, makeEl)
  const prev = makeEl()
  const next = makeEl()
  const byId: Record<string, unknown> = {
    'shared-carousel': { dataset: { total: String(total) } },
  }
  if (buttons) {
    byId['shared-carousel-prev'] = prev
    byId['shared-carousel-next'] = next
  }
  vi.stubGlobal('document', {
    getElementById: (id: string) => byId[id] ?? null,
    querySelectorAll: (selector: string) =>
      selector.includes('dot') ? dots : slides,
  })
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: reduced }),
  })
  return { slides, dots, prev, next }
}

const activeIndex = (slides: El[]) =>
  slides.findIndex((slide) => slide.style.opacity === '1')

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('initCarousel', () => {
  it('does nothing when no carousel is mounted', () => {
    vi.stubGlobal('document', {
      getElementById: () => null,
      querySelectorAll: () => [],
    })
    expect(initCarousel()).toBeUndefined()
  })

  it('does nothing when there are no slides', () => {
    const { slides } = mount({ total: 2 })
    slides.length = 0
    expect(initCarousel()).toBeUndefined()
  })

  it('shows only the first slide with matching a11y state', () => {
    const { slides, dots } = mount()
    initCarousel()
    expect(slides.map((s) => s.style.opacity)).toEqual(['1', '0', '0'])
    expect(slides.map((s) => s.style.zIndex)).toEqual(['10', '0', '0'])
    expect(slides[0].style.pointerEvents).toBe('auto')
    expect(slides[1].style.pointerEvents).toBe('none')
    expect(slides[0].attrs.get('aria-hidden')).toBe('false')
    expect(slides[1].attrs.get('aria-hidden')).toBe('true')
    expect(slides[0].attrs.has('inert')).toBe(false)
    expect(slides[1].attrs.has('inert')).toBe(true)
    expect(dots[0].className).toBe(DOT_ACTIVE_CLASS)
    expect(dots[1].className).toBe(DOT_INACTIVE_CLASS)
    expect(dots[0].attrs.get('aria-selected')).toBe('true')
    expect(dots[1].attrs.get('aria-selected')).toBe('false')
  })

  it('moves with next and prev buttons, wrapping around', () => {
    const { slides, prev, next } = mount()
    initCarousel()
    prev.click()
    expect(activeIndex(slides)).toBe(2)
    next.click()
    expect(activeIndex(slides)).toBe(0)
    next.click()
    expect(activeIndex(slides)).toBe(1)
  })

  it('jumps to a slide from its dot and via goToSlide', () => {
    const { slides, dots } = mount()
    const controls = initCarousel()
    dots[2].click()
    expect(activeIndex(slides)).toBe(2)
    expect(dots[2].attrs.get('aria-selected')).toBe('true')
    controls?.goToSlide(-1)
    expect(activeIndex(slides)).toBe(2)
    controls?.nextSlide()
    controls?.prevSlide()
    expect(activeIndex(slides)).toBe(2)
  })

  it('autoplays then resets to the slower cadence after navigating', () => {
    const { slides, next } = mount()
    initCarousel()
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS)
    expect(activeIndex(slides)).toBe(1)
    next.click()
    expect(activeIndex(slides)).toBe(2)
    vi.advanceTimersByTime(AUTOPLAY_RESET_MS - 1)
    expect(activeIndex(slides)).toBe(2)
    vi.advanceTimersByTime(1)
    expect(activeIndex(slides)).toBe(0)
  })

  it('does not autoplay under prefers-reduced-motion', () => {
    const { slides, next } = mount({ reduced: true })
    initCarousel()
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 3)
    expect(activeIndex(slides)).toBe(0)
    next.click()
    vi.advanceTimersByTime(AUTOPLAY_RESET_MS * 3)
    expect(activeIndex(slides)).toBe(1)
  })

  it('does not autoplay with a single slide', () => {
    const { slides } = mount({ total: 1 })
    initCarousel()
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 3)
    expect(activeIndex(slides)).toBe(0)
  })

  it('works without prev/next buttons', () => {
    const { slides } = mount({ buttons: false })
    const controls = initCarousel()
    controls?.nextSlide()
    expect(activeIndex(slides)).toBe(1)
    expect(() => controls?.destroy()).not.toThrow()
  })

  it('destroy stops the timer and removes every listener', () => {
    const { slides, dots, prev, next } = mount()
    const controls = initCarousel()
    expect(prev.count() + next.count() + dots[0].count()).toBe(3)
    controls?.destroy()
    expect(prev.count() + next.count()).toBe(0)
    expect(dots.every((dot) => dot.count() === 0)).toBe(true)
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 3)
    expect(activeIndex(slides)).toBe(0)
  })
})
