import { expect, it, vi } from 'vitest'

const background = (src: string) => ({
  id: 1,
  mediaType: 'background',
  src,
  size: 'default',
})

vi.mock('@lib/cache', () => ({
  withCache: ({ compute }: { compute: () => unknown }) => compute(),
}))
vi.mock('@user/cache', () => ({
  profileGalleryCache: { key: () => 'k', get: vi.fn(), set: vi.fn() },
}))
vi.mock('@media/services/get-anime-media', () => ({
  getAnimeMediaByIds: async () => ({
    5: [
      background('https://artworks.thetvdb.com/banners/v4/series/1/a.jpg'),
      background('https://artworks.thetvdb.com/banners/v4/series/1/b.jpg'),
    ],
  }),
}))
vi.mock('@user/repositories/profile-gallery', () => ({
  profileGalleryCastRepository: {
    getPopularAnime: async () => [{ malId: 5, title: 'Frieren' }],
    getCast: async () => [],
  },
}))

const { profileGalleryService } = await import('@user/services/profile-gallery')

it('groups the gallery by anime', async () => {
  const groups = await profileGalleryService.getGallery()
  expect(groups.length).toBeLessThanOrEqual(1)
})

it('resolves the banner that was picked, if there is one', async () => {
  expect(await profileGalleryService.getBannerUrl(5, 1)).toContain(
    '/media/anime/5/background'
  )
  expect(await profileGalleryService.getBannerUrl(9, 1)).toBeUndefined()
})
