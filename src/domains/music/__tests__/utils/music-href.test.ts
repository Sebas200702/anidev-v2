/**
 * Tests for the song, artist and playlist href helpers.
 *
 * @module domains/music/__tests__/utils/music-href
 */
import { describe, expect, it } from 'vitest'
import { buildArtistHref } from '@music/utils/artist-href'
import { buildMusicHref, slugifyMusicTitle } from '@music/utils/music-href'
import { buildPlaylistHref } from '@music/utils/playlist-href'

describe('slugifyMusicTitle', () => {
  it('lowercases and joins words with dashes', () => {
    expect(slugifyMusicTitle('Anytime Anywhere')).toBe('anytime-anywhere')
  })

  it('keeps non-latin letters and drops punctuation', () => {
    expect(slugifyMusicTitle('Yūsha (Hero)!')).toBe('yūsha-hero')
    expect(slugifyMusicTitle('勇者')).toBe('勇者')
  })

  it('falls back to "song" when nothing is left', () => {
    expect(slugifyMusicTitle('???')).toBe('song')
    expect(slugifyMusicTitle('')).toBe('song')
    expect(slugifyMusicTitle(undefined)).toBe('song')
  })
})

describe('buildMusicHref', () => {
  it('builds /music/:id/:slug', () => {
    expect(buildMusicHref({ id: 12476, title: 'Anytime Anywhere' })).toBe(
      '/music/12476/anytime-anywhere'
    )
  })

  it('percent-encodes the slug so the link is a valid Location header', () => {
    expect(buildMusicHref({ id: 3, title: '勇者' })).toBe(
      `/music/3/${encodeURIComponent('勇者')}`
    )
  })
})

describe('buildArtistHref', () => {
  it('builds /music/artists/:id/:slug from the MAL id', () => {
    expect(buildArtistHref({ name: 'milet', malId: 49523 })).toBe(
      '/music/artists/49523/milet'
    )
    expect(buildArtistHref({ name: 'Ling tosite sigure', malId: 7 })).toBe(
      '/music/artists/7/ling-tosite-sigure'
    )
  })

  it('percent-encodes a non-latin slug', () => {
    expect(buildArtistHref({ name: '米津玄師', malId: 9 })).toBe(
      `/music/artists/9/${encodeURIComponent('米津玄師')}`
    )
  })

  it('has no link without a MAL id or for an unknown artist', () => {
    expect(buildArtistHref({ name: 'milet' })).toBeUndefined()
    expect(buildArtistHref({ name: 'milet', malId: 0 })).toBeUndefined()
    expect(
      buildArtistHref({ name: 'Unknown Artist', malId: 5 })
    ).toBeUndefined()
    expect(buildArtistHref({ name: '', malId: 5 })).toBeUndefined()
  })
})

describe('buildPlaylistHref', () => {
  it('builds /playlists/:id/:slug', () => {
    expect(buildPlaylistHref({ id: 4, title: 'Endings para estudiar' })).toBe(
      '/playlists/4/endings-para-estudiar'
    )
  })

  it('falls back to "playlist" when the name has no letters', () => {
    expect(buildPlaylistHref({ id: 4, title: '!!!' })).toBe(
      '/playlists/4/playlist'
    )
  })
})
