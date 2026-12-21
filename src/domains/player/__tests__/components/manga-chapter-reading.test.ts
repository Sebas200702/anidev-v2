// @vitest-environment happy-dom
/**
 * Manga chapter list reading sync: the resume card.
 *
 * @module domains/player/__tests__/components/manga-chapter-reading
 */
import { syncReading } from '@manga/components/manga-chapter-list/reading'
import { PROGRESS_KEY_PREFIX } from '@manga/utils/manga-reading-plan'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const dispatch = vi.hoisted(() => vi.fn())
vi.mock('@player/commands', () => ({ dispatch }))

const store = vi.hoisted(() => ({
  state: {
    queue: { order: [] as string[], items: {} as Record<string, unknown> },
  },
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: { getState: () => store.state },
}))
vi.mock('@player/utils/manga-item', () => ({
  createMangaItem: (input: { chapterId: string; chapterNumber: number }) => ({
    resourceId: `ch-${input.chapterId}`,
    input,
  }),
}))

const stubStorage = (entries: Record<string, string>) => {
  const keys = Object.keys(entries)
  vi.stubGlobal('localStorage', {
    length: keys.length,
    key: (index: number) => keys[index] ?? null,
    getItem: (key: string) => entries[key] ?? null,
  })
}

const progressKey = (malId: number, chapterId: number) =>
  `${PROGRESS_KEY_PREFIX}guest:mangadex:${malId}:${chapterId}`

const mount = (
  index: unknown = [
    [11, 1, 20],
    [12, 2, 18],
    [13, 3, 0],
  ]
) => {
  document.body.innerHTML = `
    <section data-mal-id="7" data-language="es" data-title="Berserk"
      data-artwork-url="https://img/a.jpg" data-manga-type="manga">
      <script type="application/json" data-manga-chapter-index>${
        typeof index === 'string' ? index : JSON.stringify(index)
      }</script>
      <div data-manga-resume hidden>
        <span data-manga-resume-title></span>
        <a data-manga-resume-continue></a>
      </div>
    </section>`
  return document.querySelector('section') as HTMLElement
}

beforeEach(() => {
  dispatch.mockReset()
  store.state.queue = { order: [], items: {} }
})
afterEach(() => vi.unstubAllGlobals())

describe('syncReading', () => {
  it('reveals the resume card at the last started chapter', () => {
    stubStorage({ [progressKey(7, 12)]: '4' })
    const root = mount()
    syncReading(root)
    const resume = root.querySelector('[data-manga-resume]') as HTMLElement
    expect(resume.hidden).toBe(false)
    expect(root.querySelector('[data-manga-resume-title]')?.textContent).toBe(
      'Chapter 2 · page 5 / 18'
    )
    const link = root.querySelector('a') as HTMLAnchorElement
    expect(link.getAttribute('href')).toBe('/manga/7/chapter/12')
    expect(link.dataset.chapterId).toBe('12')
    expect(link.dataset.chapterNumber).toBe('2')
  })

  it('omits the page total when the chapter page count is unknown', () => {
    stubStorage({ [progressKey(7, 13)]: '2' })
    const root = mount()
    syncReading(root)
    expect(root.querySelector('[data-manga-resume-title]')?.textContent).toBe(
      'Chapter 3 · page 3'
    )
  })

  it('keeps the card hidden for a reader who never started', () => {
    stubStorage({})
    const root = mount()
    syncReading(root)
    expect(
      (root.querySelector('[data-manga-resume]') as HTMLElement).hidden
    ).toBe(true)
  })

  it('does nothing without chapters or on a broken index', () => {
    stubStorage({ [progressKey(7, 12)]: '4' })
    const empty = mount([])
    syncReading(empty)
    const broken = mount('{not json')
    expect(() => syncReading(broken)).not.toThrow()
    expect(
      (broken.querySelector('[data-manga-resume]') as HTMLElement).hidden
    ).toBe(true)
  })

  it('survives an unreadable storage', () => {
    vi.stubGlobal('localStorage', {
      get length(): number {
        throw new Error('blocked')
      },
    })
    const root = mount()
    expect(() => syncReading(root)).not.toThrow()
  })

  it('accepts an index passed in by the caller', () => {
    stubStorage({ [progressKey(7, 11)]: '1' })
    const root = mount([])
    syncReading(root, [[11, 1, 5]])
    expect(root.querySelector('[data-manga-resume-title]')?.textContent).toBe(
      'Chapter 1 · page 2 / 5'
    )
  })
})
