import { describe, expect, it } from 'vitest'
import { artistDetailFixture } from '@music/fixtures/artist-detail'
import {
  buildArtistPageJsonLd,
  buildSongPageJsonLd,
} from '@music/utils/page-meta'

describe('buildSongPageJsonLd', () => {
  it('links the song artists to their artist pages', () => {
    const [song, crumbs] = buildSongPageJsonLd({
      baseUrl: 'https://anidev.app',
      href: '/music/951/believe',
      title: 'Believe',
      coverPath: '/media/music/951/cover',
      artists: [{ id: 3631, name: 'Nana Mizuki' }],
    })['@graph']
    expect(song).toMatchObject({
      '@type': 'MusicRecording',
      byArtist: [
        {
          name: 'Nana Mizuki',
          url: 'https://anidev.app/artist/3631/nana-mizuki',
        },
      ],
    })
    expect(crumbs['@type']).toBe('BreadcrumbList')
  })
})

describe('buildArtistPageJsonLd of a group', () => {
  it('is a MusicGroup with its founding year and no birth date', () => {
    const graph = JSON.stringify(
      buildArtistPageJsonLd({
        baseUrl: 'https://anidev.app',
        artist: {
          ...artistDetailFixture,
          kind: 'group',
          formed: 'Apr 2009',
        },
        slug: 'sphere',
        tab: 'overview',
      })
    )
    expect(graph).toContain('"@type":"MusicGroup"')
    expect(graph).toContain('"foundingDate":"2009"')
    expect(graph).not.toContain('birthDate')
  })
})
