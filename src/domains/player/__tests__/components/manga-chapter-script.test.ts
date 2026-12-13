// @vitest-environment happy-dom
/**
 * Manga chapter list script: chapter launch, queue button and language switch.
 *
 * @module domains/player/__tests__/components/manga-chapter-script
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  playMangaChapter: vi.fn(),
  applyChapters: vi.fn(),
  findRoot: vi.fn(),
  queueFollowing: vi.fn(),
  syncReading: vi.fn(),
  renderPage: vi.fn(),
}))
vi.mock('@player/commands', () => ({ playMangaChapter: m.playMangaChapter }))
vi.mock('@manga/components/manga-read-button/controller', () => ({
  applyChapters: m.applyChapters,
  findRoot: m.findRoot,
}))
vi.mock('@manga/components/manga-chapter-list/reading', () => ({
  queueFollowing: m.queueFollowing,
  syncReading: m.syncReading,
}))
vi.mock('@manga/components/manga-chapter-list/rows', () => ({
  renderPage: m.renderPage,
}))

await import('@manga/components/manga-chapter-list/script')

const mount = (pending = false) => {
  document.body.innerHTML = `
    <button data-manga-queue></button>
    <section data-manga-chapters data-mal-id="7" data-language="es"
      data-title="Berserk" data-artwork-url="https://img/a.jpg"
      data-manga-type="manga" data-page="2" data-pending="${pending}">
      <a data-chapter-id="12" data-chapter-number="2" href="#"><b>Ch 2</b></a>
      <select data-manga-language><option value="en">en</option></select>
    </section>`
  document.dispatchEvent(new Event('astro:page-load'))
  return document.querySelector('section') as HTMLElement
}

const click = (target: Element, init: MouseEventInit = {}) =>
  target.dispatchEvent(
    new MouseEvent('click', { bubbles: true, button: 0, ...init })
  )

beforeEach(() => vi.clearAllMocks())
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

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

  it('queues the following chapters from the queue button', () => {
    const root = mount()
    click(document.querySelector('[data-manga-queue]') as Element)
    expect(m.queueFollowing).toHaveBeenCalledWith(root)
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
