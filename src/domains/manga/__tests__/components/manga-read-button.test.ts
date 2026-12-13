// @vitest-environment happy-dom
/**
 * The hero read button: launch path, loading state, error and empty states.
 *
 * @module domains/manga/__tests__/components/manga-read-button
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const playMangaChapter = vi.fn()
vi.mock('@player/commands', () => ({
  dispatch: vi.fn(),
  playMangaChapter: (input: unknown) => playMangaChapter(input),
}))
const navigate = vi.fn()
vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: (href: string) => navigate(href),
}))

const { applyChapters, findRoot, syncReadButton } = await import(
  '../../components/manga-read-button/controller'
)
const { handleReadClick, handleReadKey, loadAndRead } = await import(
  '../../components/manga-read-button/launch'
)

const build = (state: 'ready' | 'unknown', attrs = ''): HTMLElement => {
  document.body.innerHTML = `
    <div data-manga-read-root data-mal-id="7" data-language="en" data-title="Y">
      <a href="/manga/7/y/chapters" data-manga-read data-state="${state}" ${attrs}>
        <svg data-manga-read-icon></svg>
        <svg data-manga-read-spinner class="hidden"></svg>
        <span data-manga-read-label>Start reading</span>
      </a>
      <div data-manga-read-error hidden><button data-manga-read-retry></button></div>
      <script type="application/json" data-manga-read-index>[[30,3,9],[10,1,9]]</script>
    </div>`
  return findRoot() as HTMLElement
}

const click = (selector: string, init: Partial<MouseEvent> = {}) => {
  const target = document.querySelector(selector) as Element
  const event = {
    target,
    button: 0,
    preventDefault: vi.fn(),
    ...init,
  } as unknown as MouseEvent
  handleReadClick(event)
  return event
}

const respond = (...bodies: object[]) => {
  const fetchMock = vi.fn()
  for (const body of bodies) {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: body }),
    })
  }
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const memory = new Map<string, string>()
const storage = {
  get length() {
    return memory.size
  },
  key: (index: number) => [...memory.keys()][index] ?? null,
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
}

beforeEach(() => {
  playMangaChapter.mockClear()
  navigate.mockClear()
  memory.clear()
  vi.unstubAllGlobals()
  vi.stubGlobal('localStorage', storage)
})

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('ready button', () => {
  it('launches the player for its chapter and keeps the href', () => {
    build('ready', 'data-chapter-id="10" data-chapter-number="1"')
    const event = click('[data-manga-read]')
    expect(playMangaChapter).toHaveBeenCalledWith(
      expect.objectContaining({ malId: 7, chapterId: '10', chapterNumber: 1 })
    )
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  it('leaves ctrl/middle clicks to the browser', () => {
    build('ready', 'data-chapter-id="10" data-chapter-number="1"')
    click('[data-manga-read]', { ctrlKey: true })
    click('[data-manga-read]', { button: 1 })
    expect(playMangaChapter).not.toHaveBeenCalled()
  })

  it('shows "Continue ch. N" from saved progress', () => {
    build('ready', 'data-chapter-id="10" data-chapter-number="1"')
    localStorage.setItem('anidev:manga:progress:mangadex:7:30', '2')
    syncReadButton()
    const link = document.querySelector('[data-manga-read]')
    expect(link?.getAttribute('href')).toBe('/manga/7/chapter/30')
    expect(link?.textContent).toContain('Continue ch. 3')
  })

  it('activates with Space like a real button', () => {
    build('ready', 'data-chapter-id="10" data-chapter-number="1"')
    const link = document.querySelector('[data-manga-read]') as HTMLElement
    const spy = vi.spyOn(link, 'click')
    const preventDefault = vi.fn()
    handleReadKey({ key: ' ', target: link, preventDefault } as never)
    expect(preventDefault).toHaveBeenCalled()
    expect(spy).toHaveBeenCalled()
  })
})

describe('unknown button', () => {
  it('shows a busy state, polls, then launches the first chapter', async () => {
    const root = build('unknown')
    const fetchMock = respond(
      { chapters: [], pending: true },
      {
        chapters: [
          { id: 30, number: 3 },
          { id: 10, number: 1 },
        ],
        pending: false,
      }
    )
    vi.useFakeTimers()
    const event = click('[data-manga-read]')
    expect(event.preventDefault).toHaveBeenCalled()
    const link = root.querySelector('[data-manga-read]') as HTMLElement
    expect(link.getAttribute('aria-busy')).toBe('true')
    expect(link.querySelector('[data-manga-read-label]')?.textContent).toBe(
      'Loading…'
    )
    await vi.advanceTimersByTimeAsync(2000)
    vi.useRealTimers()
    await settle()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/manga/7/chapters?lang=en',
      expect.anything()
    )
    expect(playMangaChapter).toHaveBeenCalledWith(
      expect.objectContaining({ chapterId: '10' })
    )
    expect(navigate).toHaveBeenCalledWith('/manga/7/chapter/10')
    expect(link.getAttribute('aria-busy')).toBe('false')
  })

  it('shows an inline error with Retry on failure, never a silent no-op', async () => {
    const root = build('unknown')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')))
    vi.useFakeTimers()
    const pending = loadAndRead(root)
    await vi.advanceTimersByTimeAsync(20000)
    await pending
    vi.useRealTimers()
    expect(
      (root.querySelector('[data-manga-read-error]') as HTMLElement).hidden
    ).toBe(false)
    expect(navigate).not.toHaveBeenCalled()
  })

  it('disables itself when the list settles empty', async () => {
    const root = build('unknown')
    respond({ chapters: [], pending: false })
    await loadAndRead(root)
    const link = root.querySelector('[data-manga-read]') as HTMLElement
    expect(link.getAttribute('aria-disabled')).toBe('true')
    expect(link.textContent).toContain('No chapters yet')
  })

  it('upgrades to a ready link when the list hydrates elsewhere', () => {
    const root = build('unknown')
    applyChapters(root, [{ id: 10, number: 1 }], false)
    const link = root.querySelector('[data-manga-read]') as HTMLAnchorElement
    expect(link.dataset.state).toBe('ready')
    expect(link.getAttribute('href')).toBe('/manga/7/chapter/10')
  })
})
