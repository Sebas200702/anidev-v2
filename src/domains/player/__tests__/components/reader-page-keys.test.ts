/**
 * Reader keys pressed outside the reader, on its page.
 *
 * @module domains/player/__tests__/components/reader-page-keys
 */
import { handleReaderPageKey } from '@player/components/MangaReader/use-reader-keys'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({ next: vi.fn() }))

vi.mock('@player/services/manga-session', () => ({
  getMangaSession: () => ({
    controls: { next: m.next, previous: m.next },
    store: { getState: () => ({ reading: { direction: 'rtl' }, zoom: 1 }) },
  }),
}))
vi.mock('@player/utils/manga-view', () => ({ resolveNavKey: () => 'next' }))

/** An element inside the given regions. */
const inside = (...regions: string[]) => ({
  closest: (selector: string) =>
    regions.some((region) => selector.includes(region)) ? {} : null,
})
const press = (target: unknown, key = 'ArrowLeft') =>
  handleReaderPageKey({
    key,
    target,
    preventDefault: () => {},
  } as unknown as KeyboardEvent)

const body = { closest: () => null }
beforeEach(() => void vi.stubGlobal('document', { body }))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('reader keys on the page', () => {
  it('turns pages with nothing focused or a button of the bar focused', () => {
    press(body)
    press(inside('data-player-dock-bar'))
    expect(m.next).toHaveBeenCalledTimes(2)
  })

  it('leaves alone scrolling, other places and controls with arrows', () => {
    press(body, 'ArrowDown')
    press(inside())
    press(inside('data-player-dock-bar', '[role=slider]'))
    expect(m.next).not.toHaveBeenCalled()
  })
})
