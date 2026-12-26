// @vitest-environment happy-dom
/**
 * Unit tests for the quick-search preview hero, plates and overlays.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-render-hero
 */
import { describe, expect, it } from 'vitest'
import { makeHero } from '@search/components/quick-search/preview/hero'
import type { MangaPreview, MusicPreview } from '@search/utils/preview-facts'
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

const images = (hero: HTMLElement) =>
  [...hero.querySelectorAll('img:not([aria-hidden])')].map((image) =>
    image.getAttribute('src')
  )

const manga: MangaPreview = {
  type: 'manga',
  imageUrl: 'https://x.test/large.jpg',
  synopsis: null,
  genres: [],
  authors: [],
  publishedFrom: null,
  publishedTo: null,
  members: 25000,
  popularityRank: 12,
  adaptation: null,
}

const music: MusicPreview = {
  type: 'music',
  imageUrl: 'https://x.test/cover.jpg',
  typeCode: 'OP',
  anime: null,
  sequence: 2,
  episodes: null,
  streams: [],
  artist: null,
  moreByArtist: [],
}

describe('makeHero (image)', () => {
  it('decorates a hero without any image', () => {
    const hero = makeHero(
      row({ status: 'Currently Airing', score: '9.1', note: '#1' })
    )
    expect(hero.querySelector('img')).toBeNull()
    expect(hero.querySelector('[data-status="airing"]')).not.toBeNull()
    expect(hero.textContent).toContain('9.1')
    expect(hero.textContent).toContain('#1')
  })

  it('layers the large image over the small book cover', () => {
    const hero = makeHero(
      row({ type: 'manga', thumb: 'book', imageUrl: 'https://x.test/s.jpg' }),
      manga
    )
    expect(images(hero)).toEqual([
      'https://x.test/s.jpg',
      'https://x.test/s.jpg',
      'https://x.test/large.jpg',
    ])
    expect(hero.innerHTML).toContain('manga-spine')
    expect(hero.textContent).toContain('Popularity #12')
    expect(hero.textContent).toContain('25K members')
  })

  it('falls back to the large image as a portrait rectangle for people', () => {
    const hero = makeHero(
      row({ type: 'characters', thumb: 'round', meta: 'A · B +3' }),
      { ...manga, type: 'characters', voiceCast: [], appearances: [] } as never
    )
    expect(images(hero)).toHaveLength(2)
    expect(hero.innerHTML).not.toContain('rounded-full')
    expect(hero.textContent).toContain('4 anime')
  })

  it('counts one anime for a character without extras', () => {
    const hero = makeHero(row({ type: 'characters', meta: '' }))
    expect(hero.textContent).toContain('1 anime')
  })

  it('shows a music cover with badge, sequence and play button', () => {
    const hero = makeHero(
      row({
        type: 'music',
        thumb: 'square',
        badge: 'OP',
        imageUrl: 'https://x.test/cover.jpg',
        audioUrl: '/a.mp3',
      }),
      music
    )
    expect(images(hero)).toHaveLength(2)
    expect(hero.textContent).toContain('OP 2')
    expect(hero.querySelector('[data-qs-play="/a.mp3"]')).not.toBeNull()
    expect(hero.textContent).toContain('Preview')
  })

  it('omits the play button and sequence when missing', () => {
    const hero = makeHero(row({ type: 'music', badge: 'ED' }))
    expect(hero.querySelector('[data-qs-play]')).toBeNull()
    expect(hero.textContent).toBe('ED')
  })

  it('tags artists and lists staff roles and anime votes', () => {
    expect(makeHero(row({ type: 'artists' })).textContent).toBe('ARTIST')
    const staff = makeHero(
      row({ type: 'staff', tag: 'VA', meta: 'JP · 12 ROLES' })
    )
    expect(staff.textContent).toBe('VA12 roles')
    expect(makeHero(row({ type: 'staff' })).textContent).toBe('')
    const anime = makeHero(row({}), {
      type: 'anime',
      scoredBy: 7848,
    } as never)
    expect(anime.textContent).toContain('7.8K votes')
  })
})
