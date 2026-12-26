// @vitest-environment happy-dom
/**
 * The hero read button pointed at the newest saved position.
 *
 * @module domains/manga/__tests__/components/manga-read-resume
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const loadMangaResume = vi.fn()
vi.mock('@search/components/hero-continue', () => ({
  loadMangaResume: () => loadMangaResume(),
}))
const seedLocalManga = vi.fn()
vi.mock('@search/components/continue-shelf/local', () => ({
  seedLocalManga: (item: unknown) => seedLocalManga(item),
}))

const markReading = vi.fn()
vi.mock('@manga/components/manga-chapter-list/reading', () => ({
  markReading: (root: Element) => markReading(root),
}))

const { resumeReadButton } = await import(
  '@manga/components/manga-read-button/resume'
)

const link = () => document.querySelector('a') as HTMLAnchorElement

beforeEach(() => {
  vi.clearAllMocks()
  document.body.innerHTML = `
    <div data-manga-read-root data-mal-id="7">
      <a href="/manga/7/y/chapters" data-manga-read data-state="unknown">
        <span data-manga-read-label>Start reading</span>
        <span data-continue-bar hidden><span data-continue-fill></span></span>
      </a>
    </div>`
})

describe('resumeReadButton', () => {
  it('leaves the button alone without saved progress', async () => {
    loadMangaResume.mockResolvedValue(null)
    await resumeReadButton()
    expect(link().getAttribute('href')).toBe('/manga/7/y/chapters')
    expect(link().textContent?.trim()).toBe('Start reading')
  })

  it('continues the chapter and draws how far it was read', async () => {
    const account = { kind: 'manga' }
    loadMangaResume.mockResolvedValue({
      chapterId: '40',
      chapterNumber: 381,
      share: 0.6,
      account,
    })
    await resumeReadButton()
    expect(link().getAttribute('href')).toBe('/manga/7/chapter/40')
    expect(link().dataset.state).toBe('ready')
    expect(link().textContent?.trim()).toBe('Continue ch. 381')
    expect(
      link().querySelector<HTMLElement>('[data-continue-bar]')?.hidden
    ).toBe(false)
    expect(
      link().querySelector<HTMLElement>('[data-continue-fill]')?.style.width
    ).toBe('60%')
    expect(seedLocalManga).toHaveBeenCalledWith(account)
  })
})

describe('resumeReadButton and the chapter list', () => {
  it('marks the list again once the account position is on the device', async () => {
    document.body.innerHTML += '<div data-manga-chapters></div>'
    loadMangaResume.mockResolvedValue({
      chapterId: '40',
      chapterNumber: 381,
      share: 0,
      account: { kind: 'manga' },
    })
    await resumeReadButton()
    expect(markReading).toHaveBeenCalledWith(
      document.querySelector('[data-manga-chapters]')
    )
  })
})
