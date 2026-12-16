/**
 * Tests for the song cover lookup helpers.
 *
 * @module domains/music/__tests__/services/music-cover-helpers
 */
import { describe, expect, it } from 'vitest'
import {
  buildItunesLookupUrl,
  buildItunesSearchUrl,
  buildSpotifyOembedUrl,
  pickItunesArtwork,
  pickSpotifyThumbnail,
  toLargeSpotifyArtwork,
} from '@music/services/music-cover/helpers'

describe('iTunes urls', () => {
  it('looks a track up by id in its store country', () => {
    expect(buildItunesLookupUrl('1537418083', 'jp')).toBe(
      'https://itunes.apple.com/lookup?id=1537418083&country=jp'
    )
    expect(buildItunesLookupUrl('9', null)).toBe(
      'https://itunes.apple.com/lookup?id=9&country=us'
    )
  })

  it('searches one song by title and artist in the Japanese store', () => {
    expect(buildItunesSearchUrl('Uso', 'SID')).toBe(
      'https://itunes.apple.com/search?term=Uso+SID&entity=song&limit=1&country=jp'
    )
  })
})

describe('pickItunesArtwork', () => {
  it('returns the first artwork upscaled to 600x600', () => {
    expect(
      pickItunesArtwork({
        results: [
          {
            artworkUrl100:
              'https://is1-ssl.mzstatic.com/image/thumb/a/b.jpg/100x100bb.jpg',
          },
        ],
      })
    ).toBe('https://is1-ssl.mzstatic.com/image/thumb/a/b.jpg/600x600bb.jpg')
  })

  it('returns undefined without results or for an unexpected payload', () => {
    expect(pickItunesArtwork({ results: [] })).toBeUndefined()
    expect(pickItunesArtwork({ error: 'nope' })).toBeUndefined()
    expect(pickItunesArtwork(null)).toBeUndefined()
  })
})

describe('Spotify oEmbed', () => {
  it('builds the oEmbed url of a track link', () => {
    expect(
      buildSpotifyOembedUrl(
        'https://open.spotify.com/track/4OQq1bcP12GQQXJNupxqfR'
      )
    ).toBe(
      'https://open.spotify.com/oembed?url=https%3A%2F%2Fopen.spotify.com%2Ftrack%2F4OQq1bcP12GQQXJNupxqfR'
    )
  })

  it('reads the thumbnail and ignores other payloads', () => {
    expect(
      pickSpotifyThumbnail({ thumbnail_url: 'https://i.scdn.co/image/x' })
    ).toBe('https://i.scdn.co/image/x')
    expect(pickSpotifyThumbnail({ title: 'again' })).toBeUndefined()
  })

  it('upgrades the 300px album art to the 640px variant', () => {
    expect(
      pickSpotifyThumbnail({
        thumbnail_url:
          'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02abc',
      })
    ).toBe('https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273abc')
  })
})

describe('toLargeSpotifyArtwork', () => {
  it('swaps the 64px and 300px album art ids for the 640px one', () => {
    expect(
      toLargeSpotifyArtwork('https://i.scdn.co/image/ab67616d00004851abc')
    ).toBe('https://i.scdn.co/image/ab67616d0000b273abc')
    expect(
      toLargeSpotifyArtwork('https://i.scdn.co/image/ab67616d0000b273abc')
    ).toBe('https://i.scdn.co/image/ab67616d0000b273abc')
  })

  it('leaves other covers alone', () => {
    const itunes = 'https://is1-ssl.mzstatic.com/image/thumb/a/600x600bb.jpg'
    expect(toLargeSpotifyArtwork(itunes)).toBe(itunes)
  })
})
