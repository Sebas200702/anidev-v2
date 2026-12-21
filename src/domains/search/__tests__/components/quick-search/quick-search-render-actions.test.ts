// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search preview actions.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-render-actions
 */
import { describe, expect, it } from 'vitest'
import { makeActions } from '@search/components/quick-search/preview/actions'
import type { QuickSearchRow } from '@search/utils/search-rows'

const row = (extra: Partial<QuickSearchRow>): QuickSearchRow => ({
  id: 'x-1',
  type: 'anime',
  title: 'Title',
  meta: '',
  thumb: 'poster',
  href: '/x',
  ...extra,
})

const describeActions = (actions: HTMLElement[]) =>
  actions.map((node) => [node.textContent, node.getAttribute('href')])

describe('makeActions', () => {
  it('opens anime rows with the Enter hint', () => {
    const [open] = makeActions(row({}))
    expect(open.textContent).toBe('Open↵')
    expect(open.getAttribute('tabindex')).toBe('-1')
    expect(open.querySelector('kbd')).not.toBeNull()
  })

  it('adds the adaptation to manga rows when known', () => {
    const manga = row({ type: 'manga', href: '/manga/2' })
    expect(makeActions(manga)).toHaveLength(1)
    const actions = makeActions(manga, {
      type: 'manga',
      adaptation: { malId: 9, title: 'A', imageUrl: '/a' },
    } as never)
    expect(describeActions(actions)).toEqual([
      ['Open↵', '/manga/2'],
      ['Watch anime', '/anime/9/a'],
    ])
  })

  it('links music rows to their anime and artist', () => {
    const music = row({ type: 'music', href: '/anime/1', subtitle: 'Yoko' })
    const [open, artist] = makeActions(music)
    expect(open.textContent).toBe('Open anime↵')
    expect(artist.getAttribute('href')).toBe('/search?q=Yoko&type=music')
    const loaded = makeActions(music, {
      type: 'music',
      artist: { id: 1, name: 'Seatbelts' },
    } as never)
    expect(loaded[1].getAttribute('href')).toBe('/artist/1/seatbelts')
    const bare = makeActions(row({ type: 'music', href: '/music/1' }))
    expect(describeActions(bare)).toEqual([['Open↵', '/music/1']])
  })

  it('plays the top song of an artist when loaded', () => {
    const artist = row({ type: 'artists', href: '/artist/1' })
    expect(describeActions(makeActions(artist))).toEqual([
      ['Open↵', '/artist/1'],
    ])
    const [play, open] = makeActions(artist, {
      type: 'artists',
      topSongs: [{ title: 'Tank!', audioUrl: '/a.mp3' }],
    } as never)
    expect(play.tagName).toBe('BUTTON')
    expect(play.dataset.qsPlay).toBe('/a.mp3')
    expect(play.textContent).toBe('Play top')
    expect(open.textContent).toBe('Open')
  })

  it('counts studio and magazine works when loaded', () => {
    const studio = row({ type: 'studios' })
    expect(makeActions(studio)[0].textContent).toBe('Open↵')
    expect(
      makeActions(studio, { type: 'studios', studioWorks: 40 } as never)[0]
        .textContent
    ).toBe('All 40 titles↵')
    const magazine = row({ type: 'magazines' })
    expect(makeActions(magazine)[0].textContent).toBe('Open↵')
    expect(
      makeActions(magazine, { type: 'magazines', works: 12 } as never)[0]
        .textContent
    ).toBe('Browse 12 manga↵')
  })
})
