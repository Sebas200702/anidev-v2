import { describe, expect, it } from 'vitest'
import {
  buildMusicRecordingJsonLd,
  buildOrganizationJsonLd,
} from '@seo/utils/json-ld'

describe('buildMusicRecordingJsonLd', () => {
  it('builds a MusicRecording with artists, cover and url', () => {
    expect(
      buildMusicRecordingJsonLd({
        baseUrl: 'https://anidev.app',
        url: '/music/951/believe',
        title: 'Believe',
        coverPath: '/media/music/951/cover.webp',
        artists: [{ name: 'Nana Mizuki', path: '/artist/3631/nana-mizuki' }],
        albumName: 'Album X',
      })
    ).toEqual({
      '@type': 'MusicRecording',
      name: 'Believe',
      url: 'https://anidev.app/music/951/believe',
      image: 'https://anidev.app/media/music/951/cover.webp',
      byArtist: [
        {
          '@type': 'MusicGroup',
          name: 'Nana Mizuki',
          url: 'https://anidev.app/artist/3631/nana-mizuki',
        },
      ],
      inAlbum: { '@type': 'MusicAlbum', name: 'Album X' },
    })
  })

  it('omits byArtist and inAlbum when unknown', () => {
    const node = buildMusicRecordingJsonLd({
      baseUrl: 'https://anidev.app',
      url: '/music/1/x',
      title: 'X',
      artists: [],
    })
    expect(Object.keys(node).sort()).toEqual(['@type', 'name', 'url'])
  })
})

describe('buildOrganizationJsonLd', () => {
  it('builds an Organization with logo and founding date', () => {
    expect(
      buildOrganizationJsonLd({
        baseUrl: 'https://anidev.app',
        url: '/studio/1/studio-pierrot',
        name: 'Studio Pierrot',
        alternateNames: ['Pierrot'],
        description: 'Studio.',
        logoPath: '/media/studio/1/logo',
        foundingDate: '1979-05-01T00:00:00.000Z',
      })
    ).toEqual({
      '@type': 'Organization',
      name: 'Studio Pierrot',
      alternateName: ['Pierrot'],
      description: 'Studio.',
      url: 'https://anidev.app/studio/1/studio-pierrot',
      logo: 'https://anidev.app/media/studio/1/logo',
      foundingDate: '1979-05-01',
    })
  })

  it('omits everything empty', () => {
    const node = buildOrganizationJsonLd({
      baseUrl: 'https://anidev.app',
      url: '/magazine/1/x',
      name: 'X',
      logoPath: null,
      foundingDate: null,
    })
    expect(Object.keys(node).sort()).toEqual(['@type', 'name', 'url'])
  })
})
