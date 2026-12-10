// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search preview blocks of people and companies.
 *
 * @module shared/__tests__/components/quick-search-render-blocks-people
 */
import { describe, expect, it } from 'vitest'
import { makeBlock } from '@components/quick-search/preview/blocks'
import type { PreviewSong } from '@components/quick-search/preview/types'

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

describe('makeBlock (people and companies)', () => {
  it('renders character appearances and artist top songs', () => {
    const chars = makeBlock('characters', {
      type: 'characters',
      appearances: [work],
    } as never)
    expect(text(chars)).toEqual(['Appears in', 'Bebop'])
    const empty = makeBlock('characters', {
      type: 'characters',
      appearances: [],
    } as never)
    expect(text(empty)).toEqual([''])
    const artists = makeBlock('artists', {
      type: 'artists',
      topSongs: [song],
    } as never)
    expect(text(artists)[0]).toBe('Top songs')
    const none = makeBlock('artists', {
      type: 'artists',
      topSongs: [],
    } as never)
    expect(none).toHaveLength(1)
  })

  it('renders staff roles as round linked thumbs with captions', () => {
    const nodes = makeBlock('staff', {
      type: 'staff',
      knownFor: [
        {
          characterId: 1,
          character: 'Black, Jet',
          imageUrl: '/m',
          animeTitle: 'Bebop',
        },
        { characterId: 2, character: 'Ein', imageUrl: '/m', animeTitle: null },
      ],
    } as never)
    expect(nodes[0].textContent).toBe('Known for')
    const links = (nodes[1] as HTMLElement).querySelectorAll('a')
    expect(links[0].textContent).toBe('Jet BlackBebop')
    expect(links[0].className).toContain('items-center')
    expect(links[1].textContent).toBe('Ein')
    expect(links[0].getAttribute('href')).toContain('type=characters')
  })

  it('renders studio and magazine blocks', () => {
    const studio = makeBlock('studios', {
      type: 'studios',
      about: 'About',
      notableWorks: [work],
    } as never)
    expect(text(studio)).toEqual(['About', 'Notable works', 'Bebop'])
    const bare = makeBlock('studios', {
      type: 'studios',
      about: null,
      notableWorks: [],
    } as never)
    expect(bare).toHaveLength(1)
    const magazine = makeBlock('magazines', {
      type: 'magazines',
      works: 2,
      publishing: 1,
      finished: 1,
      hiatus: 0,
      topManga: [work],
    } as never)
    expect(text(magazine).slice(1)).toEqual(['Top serialized', 'Bebop'])
    const link = (magazine[2] as HTMLElement).querySelector('a')
    expect(link?.getAttribute('href')).toContain('type=manga')
    const empty = makeBlock('magazines', {
      type: 'magazines',
      works: 0,
      topManga: [],
    } as never)
    expect(empty).toHaveLength(1)
  })
})
