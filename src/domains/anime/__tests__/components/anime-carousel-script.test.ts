import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initCarousel } from '@anime/components/anime-carousel/script'
import {
  AUTOPLAY_INTERVAL_MS,
  SWIPE_THRESHOLD_PX,
} from '@anime/components/anime-carousel/consts'
import { activeIndex, mount, swipe } from './carousel-dom-fixture'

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
    const { slides, tabs, upNext } = mount()
    initCarousel()
    expect(slides.map((s) => s.style.opacity)).toEqual(['1', '0', '0'])
    expect(slides[1].attrs.get('aria-hidden')).toBe('true')
    expect(slides[1].attrs.has('inert')).toBe(true)
    expect(tabs[0].attrs.get('aria-selected')).toBe('true')
    expect(tabs[1].attrs.get('aria-selected')).toBe('false')
    expect(upNext.textContent).toBe('Title 2')
  })

  it('names the slide that follows, wrapping to the first', () => {
    const { upNext } = mount()
    const controls = initCarousel()
    controls?.goToSlide(2)
    expect(upNext.textContent).toBe('Title 1')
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
    expect(root.dataset.autoplay).toBe('off')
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
    const { root, slides, tabs, prev, next, pause, doc } = mount()
    const controls = initCarousel()
    controls?.destroy()
    for (const el of [root, prev, next, pause, doc, ...tabs]) {
      expect(el.count()).toBe(0)
    }
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 3)
    expect(activeIndex(slides)).toBe(0)
  })
})
