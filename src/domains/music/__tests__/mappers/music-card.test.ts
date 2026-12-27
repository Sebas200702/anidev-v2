/**
 * Tests for the music-card mapper.
 *
 * @module domains/music/__tests__/mappers/music-card
 * @remarks
 * Covers type-code normalization (OP/ED/UNK), label derivation, title/artist fallbacks, the
 * `/media` cover/audio URLs, store links and anime context, and list mapping with relations
 * grouped by music id. Follows the repo TDD/unit-test layout.
 */
import { describe, expect, it } from 'vitest'
import { mapMusicCard, mapMusicListToCards } from '@music/mappers/music-card'
import type { MusicArtistDB, MusicDB } from '@music/types/music-db-types'

const music = (over: Partial<MusicDB>): MusicDB =>
  ({ id: 1, title: 'Blue Bird', type: 'OP', ...over }) as MusicDB

const artist = (over: Partial<MusicArtistDB>): MusicArtistDB =>
  ({ id: 7, malId: 10, name: 'Ikimono-gakari', ...over }) as MusicArtistDB

describe('mapMusicCard', () => {
  it('maps OP to opening', () => {
    const card = mapMusicCard({ music: music({ type: 'OP' }), artists: [] })
    expect(card.type).toBe('opening')
    expect(card.typeCode).toBe('OP')
  })

  it('maps ED to ending', () => {
    const card = mapMusicCard({ music: music({ type: 'ED' }), artists: [] })
    expect(card.type).toBe('ending')
    expect(card.typeCode).toBe('ED')
  })

  it('normalizes unrecognized type codes to UNK/unknown', () => {
    const card = mapMusicCard({
      music: music({ type: 'XX' as never }),
      artists: [],
    })
    expect(card.typeCode).toBe('UNK')
    expect(card.type).toBe('unknown')
  })

  it('adds the /media cover and audio URLs of the track', () => {
    const card = mapMusicCard({ music: music({ id: 12476 }), artists: [] })
    expect(card.coverUrl).toBe('/media/music/12476/cover?w=160&r=2')
    expect(card.audioUrl).toBe('/media/music/12476/audio')
  })

  it('carries the track duration so the card can preview its own audio', () => {
    expect(
      mapMusicCard({ music: music({ duration: 212 }), artists: [] }).duration
    ).toBe(212)
  })

  it('sends a null duration when the track has none', () => {
    expect(
      mapMusicCard({ music: music({ duration: null }), artists: [] }).duration
    ).toBeNull()
    expect(mapMusicCard({ music: music({}), artists: [] }).duration).toBeNull()
  })

  it('defaults streams to [] and anime to null', () => {
    const card = mapMusicCard({ music: music({}), artists: [] })
    expect(card.streams).toEqual([])
    expect(card.anime).toBeNull()
  })

  it('carries the store links and the anime of the theme', () => {
    const streams = [{ provider: 'spotify', url: 'https://open.spotify.com/1' }]
    const anime = { malId: 52991, title: 'Sousou no Frieren' }
    const card = mapMusicCard({
      music: music({}),
      artists: [],
      streams,
      anime,
    })
    expect(card.streams).toEqual(streams)
    expect(card.anime).toEqual(anime)
  })

  it('applies title and artist fallbacks', () => {
    const card = mapMusicCard({
      music: music({ title: null as unknown as string }),
      artists: [
        artist({
          name: null as unknown as string,
          malId: null as unknown as number,
        }),
      ],
    })
    expect(card.title).toBe('Unknown Title')
    // A missing MAL link is `null` (never a fake id 0); `id` is the /artist/:id key.
    expect(card.artists).toEqual([
      { id: 7, name: 'Unknown Artist', malId: null },
    ])
  })
})

describe('mapMusicListToCards', () => {
  it('maps each row with its grouped artists', () => {
    const cards = mapMusicListToCards({
      musicList: [music({ id: 1 }), music({ id: 2 })],
      artistsByMusicId: { 1: [artist({ name: 'A' })] },
    })
    expect(cards[0].artists).toEqual([{ id: 7, name: 'A', malId: 10 }])
    expect(cards[1].artists).toEqual([])
  })

  it('attaches the streams and anime grouped by music id', () => {
    const spotify = { provider: 'spotify', url: 'https://open.spotify.com/1' }
    const frieren = { malId: 52991, title: 'Sousou no Frieren' }
    const cards = mapMusicListToCards({
      musicList: [music({ id: 1 }), music({ id: 2 })],
      artistsByMusicId: {},
      streamsByMusicId: { 1: [spotify] },
      animeByMusicId: { 1: frieren },
    })
    expect(cards[0]).toMatchObject({ streams: [spotify], anime: frieren })
    expect(cards[1]).toMatchObject({ streams: [], anime: null })
  })

  it('returns an empty array for an empty list', () => {
    expect(
      mapMusicListToCards({ musicList: [], artistsByMusicId: {} })
    ).toEqual([])
  })
})
