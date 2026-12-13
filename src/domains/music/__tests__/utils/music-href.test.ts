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
  it('points to the music search for the artist name', () => {
    expect(buildArtistHref({ name: 'milet' })).toBe(
      '/search?q=milet&type=music'
    )
  })

  it('ignores the MAL id until an artist page exists', () => {
    expect(buildArtistHref({ name: 'YOASOBI', malId: 53823 })).toBe(
      '/search?q=YOASOBI&type=music'
    )
  })

  it('returns undefined for an unknown artist', () => {
    expect(buildArtistHref({ name: '' })).toBeUndefined()
    expect(buildArtistHref({ name: 'Unknown Artist' })).toBeUndefined()
  })
})

describe('buildPlaylistHref', () => {
  it('has no page yet, so playlists render without a link', () => {
    expect(buildPlaylistHref({ id: 4, title: 'Endings' })).toBeUndefined()
  })
})
