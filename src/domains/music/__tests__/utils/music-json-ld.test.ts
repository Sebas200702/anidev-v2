/**
 * Tests for {@link buildMusicJsonLd}: the schema.org MusicRecording of a song page.
 *
 * @module domains/music/__tests__/utils/music-json-ld
 */
import { describe, expect, it } from 'vitest'
import { buildMusicJsonLd } from '@music/utils/music-json-ld'

const page = {
  title: 'Anytime Anywhere',
  href: '/music/12476/anytime-anywhere',
  coverUrl: '/media/music/12476/cover?w=640',
  artists: [{ name: 'milet' }, { name: 'Hikaru' }],
  album: 'Anytime Anywhere',
  durationSeconds: 89,
  releaseDate: '2023-11-22',
  anime: { title: 'Sousou no Frieren', href: '/anime/52991/sousou-no-frieren' },
  playCount: 41,
  seo: { description: 'Una canción.' },
}

describe('buildMusicJsonLd', () => {
  it('describes the song as a MusicRecording with absolute URLs', () => {
    expect(buildMusicJsonLd(page, 'https://anidev.app')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'MusicRecording',
      name: 'Anytime Anywhere',
      url: 'https://anidev.app/music/12476/anytime-anywhere',
      description: 'Una canción.',
      image: 'https://anidev.app/media/music/12476/cover?w=640',
      byArtist: [
        { '@type': 'MusicGroup', name: 'milet' },
        { '@type': 'MusicGroup', name: 'Hikaru' },
      ],
      inAlbum: { '@type': 'MusicAlbum', name: 'Anytime Anywhere' },
      duration: 'PT1M29S',
      datePublished: '2023-11-22',
      isPartOf: {
        '@type': 'TVSeries',
        name: 'Sousou no Frieren',
        url: 'https://anidev.app/anime/52991/sousou-no-frieren',
      },
      interactionStatistic: {
        '@type': 'InteractionCounter',
        interactionType: 'https://schema.org/ListenAction',
        userInteractionCount: 41,
      },
    })
  })

  it('leaves out what the song does not have', () => {
    const json = buildMusicJsonLd(
      {
        ...page,
        artists: [],
        album: undefined,
        durationSeconds: undefined,
        releaseDate: undefined,
        anime: null,
        playCount: 0,
      },
      'https://anidev.app'
    )
    for (const key of [
      'byArtist',
      'inAlbum',
      'duration',
      'datePublished',
      'isPartOf',
      'interactionStatistic',
    ]) {
      expect(json).not.toHaveProperty(key)
    }
  })
})
