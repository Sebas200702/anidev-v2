/**
 * Media gallery of a manga: order, labels, repeated images and URLs.
 *
 * @module domains/manga/__tests__/mappers/manga-gallery
 */
import { describe, expect, it } from 'vitest'
import { untag } from '@media/__tests__/support/untag'
import { mapMangaGallery } from '@manga/mappers/manga-gallery'

const MAL = 'https://cdn.myanimelist.net/images/manga/3/9'
const DEX = 'https://uploads.mangadex.org/covers/a'
const asset = (id: number, mediaType: string, src: string, size = '') => ({
  id,
  mediaType,
  src,
  size,
})

describe('mapMangaGallery', () => {
  it('lists banners, volumes and other covers, each image once', () => {
    const media = mapMangaGallery(
      7,
      [
        { volume: '1.00', coverUrl: `${DEX}/1.jpg` },
        { volume: '1.50', coverUrl: `${DEX}/x.jpg` },
      ],
      [
        asset(1, 'banner', 'https://s4.anilist.co/b.jpg'),
        asset(2, 'banner', 'https://media.kitsu.app/b.jpg', 'large'),
        asset(3, 'cover', `${MAL}l.webp`, 'large'),
        asset(4, 'cover', `${MAL}.webp`, 'medium'),
        asset(5, 'cover', `${MAL}l.jpg`, 'large'),
        asset(6, 'cover', `${DEX}/1.jpg`),
        asset(7, 'cover', `${DEX}/2.jpg`),
      ]
    )
    expect(untag(media.map(({ url, label }) => [url, label]))).toEqual([
      ['/media/manga/7/banner/default/1?source=anilist&r=2', undefined],
      ['/media/manga/7/banner/large/1?source=kitsu&r=2', undefined],
      ['/media/manga/7/volume/1?r=2', 'Vol. 1'],
      ['/media/manga/7/cover/large/1?source=myanimelist&r=2', undefined],
      // Second of its group: the index counts the repeated image too.
      ['/media/manga/7/cover/default/2?source=custom&r=2', undefined],
    ])
  })
})
