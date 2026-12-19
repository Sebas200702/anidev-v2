// @vitest-environment happy-dom
import { initCarousel } from '@anime/components/anime-carousel/script'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const slide = (index: number) => `
  <div data-carousel-slide data-index="${index}">
    <img data-i="${index}a" loading="${index === 0 ? 'eager' : 'lazy'}" fetchpriority="low" />
    <img data-i="${index}b" loading="${index === 0 ? 'eager' : 'lazy'}" />
  </div>`

const loading = (id: string) =>
  document.querySelector<HTMLImageElement>(`[data-i="${id}"]`)?.loading

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }))
  document.body.innerHTML = `
    <section id="shared-carousel" data-total="4">
      ${[0, 1, 2, 3].map(slide).join('')}
      <button id="shared-carousel-next"></button>
    </section>`
})
afterEach(() => vi.unstubAllGlobals())

it('keeps far slides lazy and warms the next slide up front', () => {
  initCarousel()
  expect(loading('0a')).toBe('eager')
  expect(loading('1a')).toBe('eager')
  expect(loading('1b')).toBe('eager')
  expect(loading('2a')).toBe('lazy')
  expect(loading('3b')).toBe('lazy')
})

it('promotes the slide after the new current one when advancing', () => {
  initCarousel()
  document.getElementById('shared-carousel-next')?.click()
  expect(loading('2a')).toBe('eager')
  expect(loading('3a')).toBe('lazy')
})
