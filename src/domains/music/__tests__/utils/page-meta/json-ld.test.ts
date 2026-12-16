import { describe, expect, it } from 'vitest'
import { buildSongPageJsonLd } from '@music/utils/page-meta'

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
