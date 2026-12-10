// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search preview context blocks, parts and songs.
 *
 * @module shared/__tests__/components/quick-search-render-blocks
 */
import { describe, expect, it } from 'vitest'
import { makeBlock } from '@components/quick-search/preview-blocks'
import type { PreviewSong } from '@components/quick-search/preview-types'

const work = { malId: 5, title: 'Bebop', imageUrl: '/media/anime/5' }
const song: PreviewSong = {
  id: 1,
  title: 'Tank!',
  typeCode: 'OP1',
  animeTitle: null,
  coverUrl: '/media/c',
  audioUrl: '/a.mp3',
}

const text = (nodes: Node[]) => nodes.map((node) => node.textContent)

describe('makeBlock', () => {
  it('shows a skeleton while loading and nothing on failure', () => {
    const [skeleton] = makeBlock('anime', 'loading')
    expect((skeleton as HTMLElement).dataset.qspSkeleton).toBe('')
    expect(makeBlock('anime', undefined)).toEqual([])
    expect(makeBlock('manga', { type: 'anime' } as never)).toEqual([])
  })

  it('renders anime synopsis and genre chips with overflow', () => {
    const nodes = makeBlock('anime', {
      type: 'anime',
      synopsis: 'Space.',
      genres: ['A', 'B', 'C', 'D', 'E'],
    } as never)
    expect(text(nodes)).toEqual(['Space.', 'ABC+2'])
    expect(makeBlock('anime', { type: 'anime', genres: [] } as never)).toEqual(
      []
    )
  })

  it('renders a manga adaptation, or the synopsis without one', () => {
    const adapted = makeBlock('manga', {
      type: 'manga',
      adaptation: work,
      synopsis: 'Ignored',
      genres: ['Drama'],
    } as never)
    expect(text(adapted)).toEqual([
      'Adapted as',
      'BebopAnime adaptation',
      'Drama',
    ])
    expect((adapted[1] as HTMLElement).getAttribute('href')).toBe('/anime/5')
    const plain = makeBlock('manga', {
      type: 'manga',
      adaptation: null,
      synopsis: 'Story',
      genres: [],
    } as never)
    expect(text(plain)).toEqual(['Story'])
  })

  it('renders music stores and songs by the artist', () => {
    const nodes = makeBlock('music', {
      type: 'music',
      streams: [
        { provider: 'amazon', url: 'https://a.test' },
        { provider: 'nope', url: 'https://n.test' },
      ],
      artist: { id: 1, name: 'Seatbelts' },
      moreByArtist: [song, { ...song, id: 2, animeTitle: 'Bebop' }],
    } as never)
    expect(text(nodes).slice(0, 3)).toEqual([
      'Listen on',
      'Amazon',
      'More by Seatbelts',
    ])
    const grid = nodes[1] as HTMLElement
    expect(grid.querySelectorAll('a')).toHaveLength(1)
    expect(grid.querySelector('a')?.getAttribute('title')).toBe('Amazon Music')
    const buttons = (nodes[3] as HTMLElement).querySelectorAll('button')
    expect(buttons[0].textContent).toBe('Tank!OP1')
    expect(buttons[1].textContent).toBe('Tank!OP1 · Bebop')
    expect(buttons[0].dataset.qsPlay).toBe('/a.mp3')
    expect(buttons[0].getAttribute('tabindex')).toBe('-1')
  })

  it('renders an empty music block', () => {
    const nodes = makeBlock('music', {
      type: 'music',
      streams: [],
      artist: null,
      moreByArtist: [],
    } as never)
    expect(nodes).toEqual([])
  })
})
