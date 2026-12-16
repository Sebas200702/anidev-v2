import { describe, expect, it } from 'vitest'
import { buildArtistPageMeta, buildSongPageMeta } from '@music/utils/page-meta'

describe('music page meta', () => {
  it('artist tab uses its own card and canonical', () => {
    const meta = buildArtistPageMeta(
      { id: 3631, name: 'LiSA' },
      'lisa',
      'songs'
    )
    expect(meta.title).toBe('LiSA Songs - AniDev')
    expect(meta.url).toBe('/artist/3631/lisa/songs')
    expect(meta.imageUrl).toBe('/og/artist/3631/songs.png')
    expect(meta.ogType).toBe('profile')
  })

  it('song page', () => {
    const meta = buildSongPageMeta(
      {
        id: 951,
        title: 'Believe',
        artist: 'Folder5',
        animeTitle: 'One Piece',
        typeCode: 'OP',
      },
      '/music/951/believe'
    )
    expect(meta.title).toBe('Believe by Folder5 - One Piece Opening - AniDev')
    expect(meta.imageUrl).toBe('/og/music/951.png')
    expect(meta.ogType).toBe('music.song')
    expect(meta.url).toBe('/music/951/believe')
  })
})
