// @vitest-environment happy-dom
/**
 * Unit tests for the reader's silent image retry.
 *
 * @module domains/manga/__tests__/components/image-retry
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initImageRetry } from '../../components/manga-reader/image-retry'

const build = (): { root: HTMLElement; image: HTMLImageElement } => {
  // A fresh root per test: listeners are never removed from old ones.
  const root = document.createElement('div')
  root.innerHTML =
    '<ol><li><img src="/api/manga/image/tok.sig" alt="Page 1"></li></ol>'
  document.body.replaceChildren(root)
  return { root, image: root.querySelector('img') as HTMLImageElement }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('initImageRetry', () => {
  it('reloads a failed image with a cache-busting query', () => {
    const { root, image } = build()
    initImageRetry(root)
    image.dispatchEvent(new Event('error'))
    vi.advanceTimersByTime(5000)
    expect(image.getAttribute('src')).toBe('/api/manga/image/tok.sig?r=1')
  })

  it('keeps the original path when retrying again', () => {
    const { root, image } = build()
    initImageRetry(root, { maxRetries: 3, delayMs: 10 })
    for (let attempt = 0; attempt < 2; attempt += 1) {
      image.dispatchEvent(new Event('error'))
      vi.advanceTimersByTime(5000)
    }
    expect(image.getAttribute('src')).toBe('/api/manga/image/tok.sig?r=2')
  })

  it('gives up after the retry budget', () => {
    const { root, image } = build()
    initImageRetry(root, { maxRetries: 2, delayMs: 10 })
    for (let attempt = 0; attempt < 5; attempt += 1) {
      image.dispatchEvent(new Event('error'))
      vi.advanceTimersByTime(5000)
    }
    expect(image.getAttribute('src')).toBe('/api/manga/image/tok.sig?r=2')
  })

  it('ignores errors of elements that are not images', () => {
    const { root } = build()
    initImageRetry(root)
    const other = document.createElement('video')
    root.append(other)
    expect(() => other.dispatchEvent(new Event('error'))).not.toThrow()
  })
})
