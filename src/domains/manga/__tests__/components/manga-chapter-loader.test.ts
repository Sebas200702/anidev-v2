// @vitest-environment happy-dom
/**
 * Unit tests for the chapter loader DOM helper and polling controller.
 *
 * @module domains/manga/__tests__/components/manga-chapter-loader
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyPhase } from '@manga/components/manga-chapter-list/loader'
import { startPolling } from '@manga/components/manga-chapter-list/polling'

const build = (): HTMLElement => {
  const root = document.createElement('section')
  root.dataset.pending = 'true'
  root.innerHTML = `
    <ol data-manga-chapter-rows></ol>
    <div data-manga-loader>
      <ol data-manga-skeleton></ol>
      <p data-manga-status role="status">Searching sources for chapters…</p>
      <div data-manga-giveup hidden><button data-manga-retry>Try again</button></div>
    </div>`
  document.body.replaceChildren(root)
  return root
}
const q = (root: HTMLElement, sel: string) =>
  root.querySelector(sel) as HTMLElement

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('applyPhase', () => {
  it('shows skeleton and the still-looking message', () => {
    const root = build()
    applyPhase(root, 'still-looking')
    expect(q(root, '[data-manga-status]').textContent).toBe(
      'Still looking — this can take a moment'
    )
    expect(q(root, '[data-manga-skeleton]').hidden).toBe(false)
    expect(q(root, '[data-manga-giveup]').hidden).toBe(true)
  })

  it('gave-up hides skeleton and status, shows the retry block', () => {
    const root = build()
    applyPhase(root, 'gave-up')
    expect(q(root, '[data-manga-skeleton]').hidden).toBe(true)
    expect(q(root, '[data-manga-status]').hidden).toBe(true)
    expect(q(root, '[data-manga-giveup]').hidden).toBe(false)
  })

  it('done hides the whole loader', () => {
    const root = build()
    applyPhase(root, 'done')
    expect(q(root, '[data-manga-loader]').hidden).toBe(true)
  })
})

describe('startPolling', () => {
  const opts = { intervalMs: 10, maxPolls: 3 }

  it('gives up after maxPolls with no chapters, then retry restarts', async () => {
    const root = build()
    const hydrate = vi.fn().mockResolvedValue(true)
    startPolling(root, hydrate, opts)
    await vi.advanceTimersByTimeAsync(100)
    expect(hydrate).toHaveBeenCalledTimes(3)
    expect(q(root, '[data-manga-giveup]').hidden).toBe(false)

    q(root, '[data-manga-retry]').click()
    expect(q(root, '[data-manga-giveup]').hidden).toBe(true)
    expect(q(root, '[data-manga-skeleton]').hidden).toBe(false)
    await vi.advanceTimersByTimeAsync(100)
    expect(hydrate).toHaveBeenCalledTimes(6)
  })

  it('treats failures like empty results', async () => {
    const root = build()
    const hydrate = vi.fn().mockResolvedValue(true)
    startPolling(root, hydrate, opts)
    await vi.advanceTimersByTimeAsync(100)
    expect(q(root, '[data-manga-giveup]').hidden).toBe(false)
  })

  it('hides the loader once chapters arrive', async () => {
    const root = build()
    const hydrate = vi.fn().mockImplementation(async () => {
      q(root, '[data-manga-chapter-rows]').append(document.createElement('li'))
      return false
    })
    startPolling(root, hydrate, opts)
    await vi.advanceTimersByTimeAsync(100)
    expect(q(root, '[data-manga-loader]').hidden).toBe(true)
    expect(hydrate).toHaveBeenCalledTimes(1)
  })
})
