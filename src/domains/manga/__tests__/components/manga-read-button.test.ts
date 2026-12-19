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
  '@manga/components/manga-read-button/controller'
)
const { handleReadClick, handleReadKey, loadAndRead } = await import(
  '@manga/components/manga-read-button/launch'
)

const build = (state: 'ready' | 'unknown', attrs = ''): HTMLElement => {
  document.body.innerHTML = `
    <div data-manga-read-root data-mal-id="7" data-language="en" data-title="Y">
      <a href="/manga/7/y/chapters" data-manga-read data-state="${state}" ${attrs}>
        <svg data-manga-read-icon></svg>
        <svg data-manga-read-spinner class="hidden"></svg>
        <span data-manga-read-label>Start reading</span>
      </a>
      <div data-manga-read-error hidden><span data-manga-read-error-message>Could not load the chapters.</span><button data-manga-read-retry></button></div>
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
    localStorage.setItem('anidev:manga:progress:guest:mangadex:7:30', '2')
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

  it('does not open a partial list on timeout: error with Retry, no navigation', async () => {
    const root = build('unknown')
    const partial = { chapters: [{ id: 153571, number: 5 }], pending: true }
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: partial }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const link = root.querySelector('[data-manga-read]') as HTMLElement
    link.focus()
    vi.useFakeTimers()
    const pending = loadAndRead(root)
    await vi.advanceTimersByTimeAsync(20000)
    await pending
    vi.useRealTimers()
    const error = root.querySelector('[data-manga-read-error]') as HTMLElement
    expect(error.hidden).toBe(false)
    expect(error.textContent).toContain(
      'Chapters are still loading. Try again in a moment.'
    )
    expect(playMangaChapter).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
    expect(link.getAttribute('aria-busy')).toBe('false')
    expect(document.activeElement).toBe(link)
  })

  it('Retry after a pending timeout opens the first chapter once complete', async () => {
    const root = build('unknown')
    const partial = { chapters: [{ id: 153571, number: 5 }], pending: true }
    const done = {
      chapters: [
        { id: 153596, number: 1 },
        { id: 153571, number: 5 },
      ],
      pending: false,
    }
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ data: partial }) })
    vi.stubGlobal('fetch', fetchMock)
    vi.useFakeTimers()
    const first = loadAndRead(root)
    await vi.advanceTimersByTimeAsync(20000)
    await first
    vi.useRealTimers()
    expect(navigate).not.toHaveBeenCalled()
    respond(done)
    click('[data-manga-read-retry]')
    await settle()
    expect(
      (root.querySelector('[data-manga-read-error]') as HTMLElement).hidden
    ).toBe(true)
    expect(playMangaChapter).toHaveBeenCalledWith(
      expect.objectContaining({ chapterId: '153596' })
    )
    expect(navigate).toHaveBeenCalledWith('/manga/7/chapter/153596')
  })

  it('keeps the generic message for a failed request', async () => {
    const root = build('unknown')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')))
    vi.useFakeTimers()
    const pending = loadAndRead(root)
    await vi.advanceTimersByTimeAsync(20000)
    await pending
    vi.useRealTimers()
    expect(
      root.querySelector('[data-manga-read-error-message]')?.textContent
    ).toBe('Could not load the chapters.')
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
