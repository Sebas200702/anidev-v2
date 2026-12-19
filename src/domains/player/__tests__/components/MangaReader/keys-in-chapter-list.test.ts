// @vitest-environment happy-dom
/**
 * Keys pressed inside the chapter list never reach the reader's shortcuts.
 *
 * @module domains/player/__tests__/components/MangaReader/keys-in-chapter-list
 */
import { handleReaderKey } from '@player/components/MangaReader/use-reader-keys'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  controls: { next: vi.fn(), previous: vi.fn(), setFit: vi.fn() },
}))
vi.mock('@player/services/manga-session', () => ({
  getMangaSession: () => ({
    controls: m.controls,
    store: { getState: () => ({ reading: { direction: 'ltr' }, zoom: 1 }) },
  }),
}))
vi.mock('@player/components/MangaReader/immersive', () => ({
  toggleImmersive: vi.fn(),
}))

const press = (key: string, target: Element) => {
  const preventDefault = vi.fn()
  handleReaderKey({
    key,
    target,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    preventDefault,
  } as never)
  return preventDefault
}

beforeEach(() => {
  vi.clearAllMocks()
  document.body.innerHTML =
    '<div data-manga-reader><dialog data-manga-chapters><button id="row"></button></dialog></div>'
})

describe('reader keys vs the chapter list', () => {
  it('ignores arrows and fit keys pressed on a chapter row', () => {
    const row = document.querySelector('#row') as Element
    const prevented = [press('ArrowRight', row), press('w', row)]
    expect(m.controls.next).not.toHaveBeenCalled()
    expect(m.controls.setFit).not.toHaveBeenCalled()
    for (const spy of prevented) expect(spy).not.toHaveBeenCalled()
  })

  it('still turns pages from the reader itself', () => {
    press(
      'ArrowRight',
      document.querySelector('[data-manga-reader]') as Element
    )
    expect(m.controls.next).toHaveBeenCalledOnce()
  })
})
