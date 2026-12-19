// @vitest-environment happy-dom
/**
 * Manga chapter list script: chapter launch, queue button and language switch.
 *
 * @module domains/player/__tests__/components/manga-chapter-script
 */
import { describe, expect, it, vi } from 'vitest'
import {
  m,
  mount,
  resetChapterScriptEachTest,
} from '@player/__tests__/helpers/manga-chapter-script'

await vi.hoisted(() => import('@player/__tests__/helpers/manga-chapter-script'))

await import('@manga/components/manga-chapter-list/script')

const click = (target: Element, init: MouseEventInit = {}) =>
  target.dispatchEvent(
    new MouseEvent('click', { bubbles: true, button: 0, ...init })
  )

resetChapterScriptEachTest()

describe('chapter list script', () => {
  it('syncs the resume card on load', () => {
    const root = mount()
    expect(m.syncReading).toHaveBeenCalledWith(root)
  })

  it('plays the chapter of a plain click on a chapter link', () => {
    const root = mount()
    click(root.querySelector('b') as Element)
    expect(m.playMangaChapter).toHaveBeenCalledWith({
      malId: 7,
      chapterId: '12',
      chapterNumber: 2,
      language: 'es',
      title: 'Berserk',
      artworkUrl: 'https://img/a.jpg',
      mangaType: 'manga',
    })
  })

  it.each([
    ['meta', { metaKey: true }],
    ['ctrl', { ctrlKey: true }],
    ['shift', { shiftKey: true }],
    ['alt', { altKey: true }],
    ['middle button', { button: 1 }],
  ])('leaves a %s click to the browser', (_name, init) => {
    const root = mount()
    click(root.querySelector('a') as Element, init)
    expect(m.playMangaChapter).not.toHaveBeenCalled()
  })

  it('ignores clicks outside chapter links', () => {
    const root = mount()
    click(root.querySelector('select') as Element)
    expect(m.playMangaChapter).not.toHaveBeenCalled()
  })

  it('remembers the language in a cookie and reloads with it', () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { assign })
    const root = mount()
    const select = root.querySelector('select') as HTMLSelectElement
    select.value = 'en'
    select.dispatchEvent(new Event('change', { bubbles: true }))
    expect(document.cookie).toContain('en')
    expect(assign).toHaveBeenCalledWith('?lang=en#chapters')
  })
})
