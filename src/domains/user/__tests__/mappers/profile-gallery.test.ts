import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const { mapProfileGallery, pickDefaultImages } = await import(
  '@user/mappers/profile-gallery'
)

const show = (malId: number, title: string) => ({
  malId,
  title: `${title} (romaji)`,
  titleEnglish: title,
})
const cast = (
  animeId: number,
  characterId: number,
  name: string,
  role = 'Main'
) => ({ animeId, characterId, name, role })
const background = (id: number) => ({
  id,
  mediaType: 'background',
  src: `https://artworks.thetvdb.com/${id}.jpg`,
  size: 'default',
})

describe('mapProfileGallery', () => {
  const groups = mapProfileGallery({
    animes: [show(1, 'Naruto'), show(2, 'Naruto Shippuden'), show(3, 'Erased')],
    cast: [
      cast(1, 10, 'Uzumaki, Naruto'),
      cast(1, 11, 'Haruno, Sakura', 'Supporting'),
      cast(1, 10, 'Uzumaki, Naruto', 'Supporting'),
      cast(1, 12, 'Naruto Uzumaki'),
      cast(2, 10, 'Uzumaki, Naruto'),
      cast(3, 30, 'Fujinuma, Satoru'),
      cast(3, 11, 'Haruno, Sakura', 'Supporting'),
    ],
    mediaByAnime: { 1: [1, 2, 3, 4, 5].map(background), 3: [] },
  })

  it('keeps one entry per story: a sequel shares its lead', () => {
    expect(groups.map(({ title }) => title)).toEqual(['Naruto', 'Erased'])
  })

  it('lists each character once, by first name', () => {
    expect(groups[0].characters.map(({ id, name }) => [id, name])).toEqual([
      [10, 'Naruto Uzumaki'],
      [11, 'Sakura Haruno'],
    ])
  })

  it('numbers up to four banners', () => {
    expect(groups[0].banners.map(({ variant }) => variant)).toEqual([
      1, 2, 3, 4,
    ])
    expect(groups[1].banners).toEqual([])
  })

  it('gives a user the same starting images on every visit', () => {
    const first = pickDefaultImages(groups, 'user-1')
    expect(pickDefaultImages(groups, 'user-1')).toEqual(first)
    expect(first.avatar).toBeDefined()
    expect(first.banner?.animeId).toBe(1)
    expect(pickDefaultImages([], 'user-1')).toEqual({})
  })
})
