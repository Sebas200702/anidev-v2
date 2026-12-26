// @vitest-environment happy-dom
/**
 * Manga chapter list reading sync: the row to continue from.
 *
 * @module domains/player/__tests__/components/manga-chapter-reading
 */
import { markReading } from '@manga/components/manga-chapter-list/reading'
import { swapSection } from '@manga/components/manga-chapter-list/refresh'
import { PROGRESS_KEY_PREFIX } from '@manga/utils/manga-reading-plan'
import { afterEach, describe, expect, it, vi } from 'vitest'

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

const INDEX = '[[13,3,0],[12,2,18],[11,1,20]]'

const mount = (index = INDEX) => {
  document.body.innerHTML = `
    <section data-manga-chapters data-mal-id="7">
      <details data-volume><ol>
        <li data-chapter-row="3"></li>
        <li data-chapter-row="2"></li>
        <li data-chapter-row="1"></li>
      </ol></details>
      <script type="application/json" data-manga-chapter-index>${index}</script>
    </section>`
  return document.querySelector('section') as HTMLElement
}

const states = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>('li')].map((row) => row.dataset.state)

afterEach(() => vi.unstubAllGlobals())

describe('markReading', () => {
  it('marks the furthest started chapter and the ones before it', () => {
    stubStorage({ [progressKey(7, 12)]: '4' })
    const root = mount()
    markReading(root)
    expect(states(root)).toEqual([undefined, 'current', 'read'])
    expect(root.querySelector('details')?.open).toBe(true)
  })

  it('marks nothing for a reader who never started', () => {
    stubStorage({})
    const root = mount()
    markReading(root)
    expect(states(root)).toEqual([undefined, undefined, undefined])
  })

  it('survives a broken index and an unreadable storage', () => {
    stubStorage({ [progressKey(7, 12)]: '4' })
    expect(() => markReading(mount('{not json'))).not.toThrow()
    vi.stubGlobal('localStorage', {
      get length(): number {
        throw new Error('blocked')
      },
    })
    expect(() => markReading(mount())).not.toThrow()
  })
})

describe('swapSection', () => {
  it('replaces the section content with the fresh render', () => {
    const root = mount()
    const swapped = swapSection(
      root,
      '<section data-manga-chapters data-signature="1:9" data-language="en"><p>fresh</p></section>'
    )
    expect(swapped).toBe(true)
    expect(root.textContent).toBe('fresh')
    expect(root.dataset.signature).toBe('1:9')
  })

  it('keeps the section when the page has none', () => {
    const root = mount()
    expect(swapSection(root, '<p>error</p>')).toBe(false)
    expect(root.querySelectorAll('li')).toHaveLength(3)
  })
})
