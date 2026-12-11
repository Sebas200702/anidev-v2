import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initCarousel } from '@anime/components/anime-carousel/script'
import {
  AUTOPLAY_INTERVAL_MS,
  SWIPE_THRESHOLD_PX,
} from '@anime/components/anime-carousel/consts'

type Listener = (event?: unknown) => void

const makeEl = () => {
  const listeners = new Map<string, Set<Listener>>()
  const attrs = new Map<string, string>()
  return {
    style: {} as Record<string, string>,
    textContent: '',
    attrs,
    listeners,
    dataset: {} as Record<string, string>,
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
    emit: (type: string, event?: unknown) => {
      for (const fn of listeners.get(type) ?? []) fn(event)
    },
    click: () => {
      for (const fn of listeners.get('click') ?? []) fn()
    },
    count: () =>
      [...listeners.values()].reduce((sum, set) => sum + set.size, 0),
  }
}

type El = ReturnType<typeof makeEl>

const mount = (
  options: { total?: number; reduced?: boolean; buttons?: boolean } = {}
) => {
  const { total = 3, reduced = false, buttons = true } = options
  const slides = Array.from({ length: total }, makeEl)
  const tabs = Array.from({ length: total }, makeEl)
  const root = Object.assign(makeEl(), { dataset: { total: String(total) } })
  const prev = makeEl()
  const next = makeEl()
  const pause = makeEl()
  const counter = makeEl()
  const byId: Record<string, unknown> = { 'shared-carousel': root }
  if (buttons) {
    byId['shared-carousel-prev'] = prev
    byId['shared-carousel-next'] = next
    byId['shared-carousel-pause'] = pause
  }
  vi.stubGlobal('document', {
    getElementById: (id: string) => byId[id] ?? null,
    querySelector: (selector: string) =>
      selector.includes('count') ? counter : null,
    querySelectorAll: (selector: string) =>
      selector.includes('tab') ? tabs : slides,
  })
  vi.stubGlobal('window', { matchMedia: () => ({ matches: reduced }) })
  return { root, slides, tabs, prev, next, pause, counter }
}

const activeIndex = (slides: El[]) =>
  slides.findIndex((slide) => slide.style.opacity === '1')

const swipe = (root: El, fromX: number, toX: number) => {
  root.emit('pointerdown', { pointerType: 'touch', clientX: fromX })
  root.emit('pointerup', { pointerType: 'touch', clientX: toX })
}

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
      querySelector: () => null,
      querySelectorAll: () => [],
    })
    expect(initCarousel()).toBeUndefined()
  })

  it('shows only the first slide with matching a11y state', () => {
    const { slides, tabs, counter } = mount()
    initCarousel()
    expect(slides.map((s) => s.style.opacity)).toEqual(['1', '0', '0'])
    expect(slides[1].attrs.get('aria-hidden')).toBe('true')
    expect(slides[1].attrs.has('inert')).toBe(true)
    expect(tabs[0].attrs.get('aria-selected')).toBe('true')
    expect(tabs[1].attrs.get('aria-selected')).toBe('false')
    expect(counter.textContent).toBe('01 / 03')
  })

  it('marks the tabs before the current one as done', () => {
    const { tabs } = mount()
    const controls = initCarousel()
    controls?.goToSlide(2)
    expect(tabs[0].attrs.has('data-done')).toBe(true)
    expect(tabs[1].attrs.has('data-done')).toBe(true)
    expect(tabs[2].attrs.has('data-done')).toBe(false)
  })

  it('moves with next and prev buttons, wrapping around', () => {
    const { slides, prev, next } = mount()
    initCarousel()
    prev.click()
    expect(activeIndex(slides)).toBe(2)
    next.click()
    expect(activeIndex(slides)).toBe(0)
  })

  it('jumps to a slide from its tab', () => {
    const { slides, tabs } = mount()
    initCarousel()
    tabs[2].click()
    expect(activeIndex(slides)).toBe(2)
  })

  it('autoplays and restarts the full interval after navigating', () => {
    const { slides, next } = mount()
    initCarousel()
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS)
    expect(activeIndex(slides)).toBe(1)
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS / 2)
    next.click()
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS - 1)
    expect(activeIndex(slides)).toBe(2)
    vi.advanceTimersByTime(1)
    expect(activeIndex(slides)).toBe(0)
  })

  it('pauses on hover and resumes with the remaining time', () => {
    const { root, slides } = mount()
    initCarousel()
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS - 1000)
    root.emit('pointerenter', { pointerType: 'mouse' })
    expect(root.attrs.get('data-paused')).toBe('true')
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 3)
    expect(activeIndex(slides)).toBe(0)
    root.emit('pointerleave', { pointerType: 'mouse' })
    vi.advanceTimersByTime(999)
    expect(activeIndex(slides)).toBe(0)
    vi.advanceTimersByTime(1)
    expect(activeIndex(slides)).toBe(1)
  })

  it('stays paused while focus is inside', () => {
    const { root, slides } = mount()
    initCarousel()
    root.emit('focusin')
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 2)
    expect(activeIndex(slides)).toBe(0)
    root.emit('focusout')
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS)
    expect(activeIndex(slides)).toBe(1)
  })

  it('toggles autoplay from the pause button', () => {
    const { pause, slides } = mount()
    initCarousel()
    pause.click()
    expect(pause.attrs.get('aria-pressed')).toBe('true')
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 2)
    expect(activeIndex(slides)).toBe(0)
    pause.click()
    expect(pause.attrs.get('aria-pressed')).toBe('false')
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS)
    expect(activeIndex(slides)).toBe(1)
  })

  it('navigates on a touch swipe past the threshold', () => {
    const { root, slides } = mount()
    initCarousel()
    swipe(root, 200, 200 - SWIPE_THRESHOLD_PX - 1)
    expect(activeIndex(slides)).toBe(1)
    swipe(root, 100, 100 + SWIPE_THRESHOLD_PX + 1)
    expect(activeIndex(slides)).toBe(0)
    swipe(root, 100, 100 + SWIPE_THRESHOLD_PX - 1)
    expect(activeIndex(slides)).toBe(0)
  })

  it('ignores mouse drags', () => {
    const { root, slides } = mount()
    initCarousel()
    root.emit('pointerdown', { pointerType: 'mouse', clientX: 300 })
    root.emit('pointerup', { pointerType: 'mouse', clientX: 0 })
    expect(activeIndex(slides)).toBe(0)
  })

  it('does not autoplay under prefers-reduced-motion', () => {
    const { root, slides, next } = mount({ reduced: true })
    initCarousel()
    expect(root.attrs.get('data-autoplay')).toBe('off')
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 3)
    expect(activeIndex(slides)).toBe(0)
    next.click()
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 3)
    expect(activeIndex(slides)).toBe(1)
  })

  it('does not autoplay with a single slide', () => {
    const { slides } = mount({ total: 1 })
    initCarousel()
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 3)
    expect(activeIndex(slides)).toBe(0)
  })

  it('works without the control buttons', () => {
    const { slides } = mount({ buttons: false })
    const controls = initCarousel()
    controls?.nextSlide()
    expect(activeIndex(slides)).toBe(1)
    expect(() => controls?.destroy()).not.toThrow()
  })

  it('destroy stops the timer and removes every listener', () => {
    const { root, slides, tabs, prev, next, pause } = mount()
    const controls = initCarousel()
    controls?.destroy()
    for (const el of [root, prev, next, pause, ...tabs]) {
      expect(el.count()).toBe(0)
    }
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 3)
    expect(activeIndex(slides)).toBe(0)
  })
})
