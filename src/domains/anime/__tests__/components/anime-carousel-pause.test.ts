/**
 * Unit tests for what holds the carousel autoplay: hover, keyboard focus,
 * the pause button and a hidden page; and for keeping a mounted carousel
 * across Astro's first `astro:page-load`.
 *
 * @module domains/anime/__tests__/components/anime-carousel-pause
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initCarousel } from '@anime/components/anime-carousel/script'
import { AUTOPLAY_INTERVAL_MS } from '@anime/components/anime-carousel/consts'
import { activeIndex, mount } from './carousel-dom-fixture'

const keyboardFocus = { target: { matches: () => true } }
const pointerFocus = { target: { matches: () => false } }

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('carousel autoplay holds', () => {
  it('pauses on hover and resumes with the remaining time', () => {
    const { root, slides } = mount()
    initCarousel()
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS - 1000)
    root.emit('pointerenter', { pointerType: 'mouse' })
    expect(root.dataset.paused).toBe('true')
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 3)
    expect(activeIndex(slides)).toBe(0)
    root.emit('pointerleave', { pointerType: 'mouse' })
    vi.advanceTimersByTime(999)
    expect(activeIndex(slides)).toBe(0)
    vi.advanceTimersByTime(1)
    expect(activeIndex(slides)).toBe(1)
  })

  it('stays paused while keyboard focus is inside', () => {
    const { root, slides } = mount()
    initCarousel()
    root.emit('focusin', keyboardFocus)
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

  it('keeps autoplaying after a click or tap focuses a control', () => {
    const { root, slides, tabs } = mount()
    initCarousel()
    tabs[1].click()
    root.emit('focusin', pointerFocus)
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS)
    expect(activeIndex(slides)).toBe(2)
    expect(root.dataset.paused).not.toBe('true')
  })

  it('pauses while the page is hidden and resumes with the remaining time', () => {
    const { doc, slides } = mount()
    initCarousel()
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS - 1000)
    doc.hidden = true
    doc.emit('visibilitychange')
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 5)
    expect(activeIndex(slides)).toBe(0)
    doc.hidden = false
    doc.emit('visibilitychange')
    vi.advanceTimersByTime(1000)
    expect(activeIndex(slides)).toBe(1)
  })

  it('starts held when the page opens in a background tab', () => {
    const { slides } = mount({ hidden: true })
    initCarousel()
    vi.advanceTimersByTime(AUTOPLAY_INTERVAL_MS * 2)
    expect(activeIndex(slides)).toBe(0)
  })
})

describe('isMounted', () => {
  it('tells whether the carousel it drives is still in the page', () => {
    const { root } = mount()
    const controls = initCarousel()
    expect(controls?.isMounted()).toBe(true)
    root.isConnected = false
    expect(controls?.isMounted()).toBe(false)
  })
})
