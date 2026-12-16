/**
 * Tests for the shelf rail prev/next script.
 *
 * @module shared/__tests__/components/shelf-rail-script
 */
import { initShelfRails } from '@components/shelf-rail/script'
import { describe, expect, it, vi } from 'vitest'

type Listener = (event: { target: unknown }) => void

const setup = () => {
  const listeners = new Set<Listener>()
  const track = { clientWidth: 1000, scrollBy: vi.fn() }
  const rail = { querySelector: () => track }
  const button = (direction: string) => ({
    closest: (selector: string) =>
      selector.includes('rail-scroll')
        ? { dataset: { railScroll: direction }, closest: () => rail }
        : null,
  })
  const root = {
    addEventListener: (_: string, fn: Listener) => listeners.add(fn),
    removeEventListener: (_: string, fn: Listener) => listeners.delete(fn),
  }
  const click = (target: unknown) => {
    for (const fn of listeners) fn({ target })
  }
  return { root, track, button, click, listeners }
}

describe('initShelfRails', () => {
  it('scrolls the rail track one page per click, both ways', () => {
    const { root, track, button, click } = setup()
    initShelfRails(root as never)

    click(button('next'))
    click(button('prev'))

    expect(track.scrollBy).toHaveBeenNthCalledWith(1, {
      left: 1000,
      behavior: 'smooth',
    })
    expect(track.scrollBy).toHaveBeenNthCalledWith(2, {
      left: -1000,
      behavior: 'smooth',
    })
  })

  it('ignores other clicks and detaches on dispose', () => {
    const { root, track, click, listeners } = setup()
    const dispose = initShelfRails(root as never)

    click({ closest: () => null })
    dispose()

    expect(track.scrollBy).not.toHaveBeenCalled()
    expect(listeners.size).toBe(0)
  })
})
