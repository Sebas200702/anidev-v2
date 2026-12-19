import { afterEach, beforeEach, vi } from 'vitest'

/** Spies behind the mocked collaborators of the manga chapter list script. */
export const m = {
  playMangaChapter: vi.fn(),
  applyChapters: vi.fn(),
  findRoot: vi.fn(),
  syncReading: vi.fn(),
  renderPage: vi.fn(),
}

vi.mock('@player/commands', () => ({ playMangaChapter: m.playMangaChapter }))
vi.mock('@manga/components/manga-read-button/controller', () => ({
  applyChapters: m.applyChapters,
  findRoot: m.findRoot,
}))
vi.mock('@manga/components/manga-chapter-list/reading', () => ({
  syncReading: m.syncReading,
}))
vi.mock('@manga/components/manga-chapter-list/rows', () => ({
  renderPage: m.renderPage,
}))

/** Renders the chapter section, fires the page-load hook and returns it. */
export const mount = (pending = false) => {
  document.body.innerHTML = `
    <section data-manga-chapters data-mal-id="7" data-language="es"
      data-title="Berserk" data-artwork-url="https://img/a.jpg"
      data-manga-type="manga" data-page="2" data-pending="${pending}">
      <a data-chapter-id="12" data-chapter-number="2" href="#"><b>Ch 2</b></a>
      <select data-manga-language><option value="en">en</option></select>
    </section>`
  document.dispatchEvent(new Event('astro:page-load'))
  return document.querySelector('section') as HTMLElement
}

/** Clears the spies before each test and restores timers/globals after. */
export const resetChapterScriptEachTest = () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
}
