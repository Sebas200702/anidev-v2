// @vitest-environment happy-dom
/**
 * The hero "Start reading" link follows the hydrated chapter list.
 *
 * @module domains/manga/__tests__/components/manga-hero-read-link
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const playMangaChapter = vi.fn()
vi.mock('@player/commands', () => ({
  dispatch: vi.fn(),
  playMangaChapter: (input: unknown) => playMangaChapter(input),
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: { getState: () => ({ queue: { order: [], items: {} } }) },
}))

const { launchHeroRead, syncReading } = await import(
  '../../components/manga-chapter-list/reading'
)

const build = (): HTMLElement => {
  document.body.innerHTML = `
    <a href="/manga/7/yofukashi/chapters" data-manga-read>
      <span data-manga-read-label>Start reading</span>
    </a>
    <section data-manga-chapters data-mal-id="7" data-language="en"
      data-title="Yofukashi"></section>`
  return document.querySelector('[data-manga-chapters]') as HTMLElement
}

beforeEach(() => {
  playMangaChapter.mockClear()
})

describe('hero read link', () => {
  it('points at the lowest chapter once the list arrives', () => {
    const root = build()
    syncReading(root, [
      [30, 3, 10],
      [10, 1, 10],
    ])
    const link = document.querySelector('[data-manga-read]') as HTMLElement
    expect(link.getAttribute('href')).toBe('/manga/7/chapter/10')
  })

  it('keeps the "Start reading" label when nothing was read', () => {
    const root = build()
    syncReading(root, [[10, 1, 10]])
    expect(document.querySelector('[data-manga-read-label]')?.textContent).toBe(
      'Start reading'
    )
  })

  it('launches the player for the chosen chapter on click', () => {
    const root = build()
    syncReading(root, [[10, 1, 10]])
    const link = document.querySelector('[data-manga-read]') as HTMLElement
    launchHeroRead(root, {
      target: link,
      button: 0,
    } as unknown as MouseEvent)
    expect(playMangaChapter).toHaveBeenCalledWith(
      expect.objectContaining({ malId: 7, chapterId: '10' })
    )
  })
})
