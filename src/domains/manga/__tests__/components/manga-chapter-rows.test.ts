// @vitest-environment happy-dom
/**
 * Client chapter rows: each one carries its own add-to-queue button.
 *
 * @module domains/manga/__tests__/components/manga-chapter-rows
 */
import { readQueueAddRequest } from '@components/queue-add-button/request'
import { renderPage } from '@manga/components/manga-chapter-list/rows'
import { describe, expect, it } from 'vitest'

const mount = () => {
  document.body.innerHTML = `
    <section data-manga-chapters data-mal-id="2">
      <ol data-manga-chapter-rows></ol>
      <template data-chapter-queue><button type="button"
        data-queue-add="chapter" data-queue-mal-id="2" data-queue-chapter-id="0"
        data-queue-number="0" data-queue-title="Berserk" data-queue-language="en"
        aria-label="x" title="x"><svg></svg></button></template>
    </section>`
  return document.querySelector('[data-manga-chapters]') as HTMLElement
}

describe('renderPage', () => {
  it('gives every row a button that adds that chapter', () => {
    const root = mount()
    renderPage(
      root,
      [
        { id: 9, number: 2, title: null, pageCount: 20 },
        { id: 8, number: 1, title: 'Start', pageCount: null },
      ],
      1
    )
    const buttons = [...root.querySelectorAll<HTMLElement>('li button')]
    expect(
      buttons.map((button) => readQueueAddRequest(button.dataset))
    ).toEqual([
      {
        kind: 'chapter',
        malId: 2,
        chapterId: '9',
        number: 2,
        title: 'Berserk',
        language: 'en',
      },
      {
        kind: 'chapter',
        malId: 2,
        chapterId: '8',
        number: 1,
        title: 'Berserk',
        language: 'en',
      },
    ])
    expect(buttons[0]?.getAttribute('aria-label')).toBe(
      'Add chapter 2 to queue'
    )
    expect(root.querySelector('li a')?.getAttribute('href')).toBe(
      '/manga/2/chapter/9'
    )
  })

  it('shows the volume thumbnail and the release date', () => {
    const root = mount()
    renderPage(
      root,
      [
        {
          id: 7,
          number: 1,
          title: 'Dog & Chainsaw',
          pageCount: 55,
          volume: 1,
          publishedAt: '2018-12-03',
          thumbnailUrl: '/media/manga/2/volume/1?w=96',
        },
        { id: 6, number: 2, title: null, pageCount: null },
      ],
      1
    )
    const [first, second] = [...root.querySelectorAll('li a')]
    const image = first?.querySelector('img')
    expect(image?.getAttribute('src')).toBe('/media/manga/2/volume/1?w=96')
    expect(image?.getAttribute('alt')).toBe('')
    expect(image?.getAttribute('loading')).toBe('lazy')
    const time = first?.querySelector('time')
    expect(time?.getAttribute('datetime')).toBe('2018-12-03')
    expect(time?.textContent).toBe('Dec 3, 2018')
    expect(second?.querySelector('img')).toBeNull()
    expect(second?.querySelector('time')).toBeNull()
  })
})
